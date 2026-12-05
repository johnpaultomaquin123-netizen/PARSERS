"""Flows that cross both apps. Need the kiosk, the admin app and the Web API running."""
import os
import time

import pytest
from selenium import webdriver
from selenium.webdriver.support.ui import WebDriverWait

import test_kiosk_e2e as kiosk
from utils.admin_pages import (
    ADMIN_URL, add_item, click_request_button, decide_request, delete_if_present, delete_item, login_admin,
    new_item_name, open_wallet_requests, pending_row_xpath,
)
from utils.ui import click_dialog_button, dialog_title_xpath, run_case, scroll_and_click, visible, wait_visible

WALLET = ("E2E-S01", "Wallet Request: Kiosk to Admin and Back")
STOCK = ("E2E-S02", "Inventory: Admin to Kiosk")


@pytest.fixture
def admin_url():
    return ADMIN_URL


@pytest.fixture
def admin_driver():
    """A second browser for the admin app, so the kiosk can stay logged in."""
    options = webdriver.ChromeOptions()
    if os.getenv("HEADLESS") == "1":
        options.add_argument("--headless=new")
    options.add_argument("--window-size=1366,900")
    browser = webdriver.Chrome(options=options)
    yield browser
    browser.quit()


def meta(tc_id, scenario_id, scenario_desc, tc_desc, steps, test_data, expected_result):
    return dict(
        tc_id=tc_id, scenario_id=scenario_id, scenario_desc=scenario_desc, tc_desc=tc_desc, steps=steps,
        preconditions="Kiosk, admin app and Web API running", test_data=test_data,
        expected_result=expected_result, location="Kiosk + Admin",
    )


def request_topup(driver, base_url):
    """New student logs in and asks for a +50 top-up. Returns (school_id, balance before)."""
    school_id = kiosk.generate_fresh_school_id()
    wait = kiosk.register_student(driver, base_url, school_id)
    kiosk.enter_school_id_and_login(driver, wait, school_id)
    kiosk.wait_for_catalog(driver)
    before = kiosk.read_wallet_balance(driver)
    kiosk.open_wallet(driver)
    kiosk.click_button_by_text(driver, wait, "+50", exact=True)
    scroll_and_click(driver, wait_visible(driver, "//form//button[@type='submit']", "'Confirm Top Up'"))
    click_dialog_button(driver, "Confirm Top Up Request", "Confirm Top Up")
    click_dialog_button(driver, "Request Submitted", "OK")
    click_dialog_button(driver, "Waiting for Admin Approval", "Hide Waiting Modal")
    scroll_and_click(driver, wait_visible(driver, "//button[@aria-label='Close wallet modal']", "wallet close"))
    return school_id, before


def wait_balance(driver, expected: float):
    WebDriverWait(driver, 15).until(
        lambda d: abs(kiosk.read_wallet_balance(d) - expected) < 0.005,
        f"Kiosk balance did not become {expected:.2f}",
    )


@pytest.mark.parametrize(
    "tc_id,label,notice,added",
    [("E2E-001", "Approve", "Request Approved!", 50), ("E2E-002", "Reject", "Request Declined", 0)],
)
def test_topup_decision(driver, admin_driver, base_url, admin_url, excel_reporter, tc_id, label, notice, added):
    def body():
        school_id, before = request_topup(driver, base_url)
        login_admin(admin_driver, admin_url)
        open_wallet_requests(admin_driver)
        feedback = decide_request(admin_driver, school_id, label)
        wait_visible(driver, dialog_title_xpath(notice), f"'{notice}' on the kiosk", 20)
        click_dialog_button(driver, notice, "OK")
        time.sleep(2)  # one more kiosk refresh before reading the balance
        wait_balance(driver, before + added)
        return f"{feedback} Kiosk showed '{notice}'; balance {before:.2f} -> {before + added:.2f}"

    run_case(driver, excel_reporter, body, **meta(
        tc_id, *WALLET, f"Admin clicks {label} on a +50 top-up",
        ["1. Register and log in on the kiosk.", "2. Request a +50 top-up.", f"3. {label} it in the admin."],
        "New student, +50", f"Kiosk shows '{notice}'; balance changes by {added}"))


def test_e2e005_cancel_approval_keeps_pending(driver, admin_driver, base_url, admin_url, excel_reporter):
    def body():
        school_id, before = request_topup(driver, base_url)
        login_admin(admin_driver, admin_url)
        open_wallet_requests(admin_driver)
        click_request_button(admin_driver, school_id, "Approve")
        click_dialog_button(admin_driver, "Approve Wallet Request?", "Cancel")
        time.sleep(4)  # longer than both apps' refresh intervals
        wait_visible(admin_driver, pending_row_xpath(school_id), "request still pending")
        assert not visible(driver, dialog_title_xpath("Request Approved!")), "Kiosk reported approval"
        wait_balance(driver, before)
        return f"Request stayed pending; balance stayed {before:.2f}"

    run_case(driver, excel_reporter, body, **meta(
        "E2E-005", *WALLET, "Cancelling the approval changes nothing",
        ["1. Request a top-up.", "2. In admin click Approve, then Cancel."], "New student, +50",
        "Request stays pending; balance unchanged"))


def open_kiosk_pins(driver, base_url):
    kiosk.login_to_catalog(driver, base_url)
    scroll_and_click(driver, wait_visible(driver, "//aside//button[@aria-label='Pins']", "Pins category"))


def card_xpath(name):
    return f"//div[contains(@class, 'merch-card')][.//img[@alt='{name}']]"


def test_e2e003_new_item_reaches_kiosk(driver, admin_driver, base_url, admin_url, excel_reporter):
    name = new_item_name()

    def body():
        login_admin(admin_driver, admin_url)
        add_item(admin_driver, name, "25", "10")
        open_kiosk_pins(driver, base_url)
        card = wait_visible(driver, card_xpath(name), "new item on the kiosk", 15)
        return f"Kiosk shows: {' '.join(card.text.split())}"

    try:
        run_case(driver, excel_reporter, body, **meta(
            "E2E-003", *STOCK, "Item added in admin appears in kiosk",
            ["1. Add a Pins item in admin.", "2. Open Pins on the kiosk."], name, "Item is listed"))
    finally:
        delete_if_present(admin_driver, name)


def test_e2e004_deleted_item_leaves_kiosk(driver, admin_driver, base_url, admin_url, excel_reporter):
    name = new_item_name()

    def body():
        login_admin(admin_driver, admin_url)
        add_item(admin_driver, name)
        open_kiosk_pins(driver, base_url)
        wait_visible(driver, card_xpath(name), "item before delete", 15)
        delete_item(admin_driver, name)
        WebDriverWait(driver, 15).until(lambda d: not visible(d, card_xpath(name)), "Kiosk still lists the item")
        return "Item disappeared from the kiosk after delete"

    try:
        run_case(driver, excel_reporter, body, **meta(
            "E2E-004", *STOCK, "Item deleted in admin disappears from kiosk",
            ["1. Add an item and view it on the kiosk.", "2. Delete it in admin."], name, "Item is not listed"))
    finally:
        delete_if_present(admin_driver, name)
