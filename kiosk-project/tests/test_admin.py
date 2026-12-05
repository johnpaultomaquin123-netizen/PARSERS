"""Admin app tests. Need the admin app and the Web API running."""
import time

import pytest
from selenium.webdriver.common.by import By

from utils.admin_pages import (
    ADMIN_PIN, ADMIN_URL, DASHBOARD_HEADING, LOGIN_HEADING, PIN_ERROR, WALLET_TITLE, add_item, click_row_action,
    delete_if_present, delete_item, enter_pin, fill_item_form, login_admin, new_item_name, open_admin,
    open_wallet_requests, row_xpath, set_field, submit_item_form, wait_for_banner,
)
from utils.ui import click_dialog_button, dialog_title_xpath, run_case, scroll_and_click, visible, wait_visible


@pytest.fixture
def admin_url(driver):
    driver.set_window_size(1366, 900)
    return ADMIN_URL


def meta(tc_id, scenario_id, scenario_desc, tc_desc, steps, test_data, expected_result, location):
    return dict(
        tc_id=tc_id, scenario_id=scenario_id, scenario_desc=scenario_desc, tc_desc=tc_desc, steps=steps,
        preconditions="Admin app and Web API (5099) running", test_data=test_data,
        expected_result=expected_result, location=location,
    )


LOGIN = ("ADM-S01", "Verify Admin PIN Login")
INVENTORY = ("ADM-S02", "Verify Inventory Management")
WALLET = ("ADM-S03", "Verify Wallet Request Window")


def assert_denied(driver):
    text = wait_visible(driver, PIN_ERROR, "PIN error message").text
    assert not visible(driver, DASHBOARD_HEADING), "Dashboard opened"
    return f"Access refused with '{text}'"


def test_adm001_wrong_pin_denied(driver, admin_url, excel_reporter):
    def body():
        open_admin(driver, admin_url)
        enter_pin(driver, "1111")
        return assert_denied(driver)

    run_case(driver, excel_reporter, body, **meta(
        "ADM-001", *LOGIN, "Reject a wrong PIN", ["1. Tap PIN boxes.", "2. Enter 1111."],
        "PIN = 1111", "'Incorrect PIN. Access Denied.'", "AdminLoginScreen"))


def test_adm002_incomplete_pin_denied(driver, admin_url, excel_reporter):
    def body():
        open_admin(driver, admin_url)
        enter_pin(driver, "86", press_enter=True)
        return assert_denied(driver)

    run_case(driver, excel_reporter, body, **meta(
        "ADM-002", *LOGIN, "Reject an incomplete PIN", ["1. Enter 86.", "2. Press ENTER."],
        "PIN = 86", "'Incorrect PIN. Access Denied.'", "AdminLoginScreen"))


def test_adm003_correct_pin_opens_dashboard(driver, admin_url, excel_reporter):
    def body():
        login_admin(driver, admin_url)
        return "Admin Inventory dashboard opened"

    run_case(driver, excel_reporter, body, **meta(
        "ADM-003", *LOGIN, "Log in with the correct PIN", ["1. Tap PIN boxes.", "2. Enter the 4-digit PIN."],
        "Correct PIN", "Admin Inventory dashboard", "AdminLoginScreen"))


def test_adm004_exit_admin(driver, admin_url, excel_reporter):
    def body():
        login_admin(driver, admin_url)
        scroll_and_click(driver, wait_visible(driver, "//button[starts-with(normalize-space(), 'Exit Admin')]", "Exit"))
        click_dialog_button(driver, "Exit Admin Dashboard?", "Exit Admin")
        wait_visible(driver, LOGIN_HEADING, "Admin Login")
        return "Returned to Admin Login"

    run_case(driver, excel_reporter, body, **meta(
        "ADM-004", *LOGIN, "Exit the dashboard", ["1. Click Exit Admin.", "2. Confirm."],
        "Correct PIN", "Admin Login screen", "AdminDashboard"))


def test_adm005_stay_here_keeps_dashboard(driver, admin_url, excel_reporter):
    def body():
        login_admin(driver, admin_url)
        scroll_and_click(driver, wait_visible(driver, "//button[starts-with(normalize-space(), 'Exit Admin')]", "Exit"))
        click_dialog_button(driver, "Exit Admin Dashboard?", "Stay Here")
        wait_visible(driver, DASHBOARD_HEADING, "dashboard")
        return "Stayed on the dashboard"

    run_case(driver, excel_reporter, body, **meta(
        "ADM-005", *LOGIN, "Cancelling exit keeps the dashboard", ["1. Click Exit Admin.", "2. Click Stay Here."],
        "Correct PIN", "Dashboard stays open", "AdminDashboard"))


def test_adm006_add_item(driver, admin_url, excel_reporter):
    name = new_item_name()

    def body():
        login_admin(driver, admin_url)
        add_item(driver, name, "25", "10")
        text = " ".join(driver.find_element(By.XPATH, row_xpath(name)).text.split())
        assert "₱25.00" in text, f"Wrong row: {text}"
        return f"Item added; row shows '{text}'"

    try:
        run_case(driver, excel_reporter, body, **meta(
            "ADM-006", *INVENTORY, "Add a new item", ["1. Fill the form.", "2. Click Add Item and confirm."],
            f"{name}, Pins, 25.00, stock 10", "'Item added successfully.' and a new row", "AdminDashboard"))
    finally:
        delete_if_present(driver, name)


def test_adm007_blank_name_rejected(driver, admin_url, excel_reporter):
    def body():
        login_admin(driver, admin_url)
        fill_item_form(driver, "     ", "25", "10")
        submit_item_form(driver)
        text = wait_visible(driver, "//div[normalize-space()='Item name is required.']", "name error").text
        assert not visible(driver, dialog_title_xpath("Confirm Add New Item?")), "Add was offered"
        return f"Rejected with '{text}'"

    run_case(driver, excel_reporter, body, **meta(
        "ADM-007", *INVENTORY, "Reject a name that is only spaces",
        ["1. Enter spaces as the name.", "2. Click Add Item."], "Name = spaces", "'Item name is required.'",
        "AdminDashboard"))


def check_invalid_number(driver, admin_url, field, price, stock, name):
    login_admin(driver, admin_url)
    fill_item_form(driver, name, price, stock)
    submit_item_form(driver)
    time.sleep(0.7)  # give a wrong confirmation time to appear
    element = driver.find_element(By.NAME, field)
    assert not driver.execute_script("return arguments[0].validity.valid;", element), f"'{field}' was accepted"
    assert not visible(driver, dialog_title_xpath("Confirm Add New Item?")), "Add was offered"
    assert not driver.find_elements(By.XPATH, row_xpath(name)), "Item was created"
    message = driver.execute_script("return arguments[0].validationMessage;", element)
    return f"Form not submitted; browser message: '{message}'"


def test_adm008_negative_price_rejected(driver, admin_url, excel_reporter):
    name = new_item_name()
    try:
        run_case(driver, excel_reporter,
                 lambda: check_invalid_number(driver, admin_url, "price", "-5", "10", name),
                 **meta("ADM-008", *INVENTORY, "Reject a negative price",
                        ["1. Enter price -5.", "2. Click Add Item."], "Price = -5", "Item is not added",
                        "AdminDashboard"))
    finally:
        delete_if_present(driver, name)


def test_adm009_negative_stock_rejected(driver, admin_url, excel_reporter):
    name = new_item_name()
    try:
        run_case(driver, excel_reporter,
                 lambda: check_invalid_number(driver, admin_url, "stock", "25", "-1", name),
                 **meta("ADM-009", *INVENTORY, "Reject negative stock",
                        ["1. Enter stock -1.", "2. Click Add Item."], "Stock = -1", "Item is not added",
                        "AdminDashboard"))
    finally:
        delete_if_present(driver, name)


def test_adm010_cancel_add(driver, admin_url, excel_reporter):
    name = new_item_name()

    def body():
        login_admin(driver, admin_url)
        fill_item_form(driver, name, "25", "10")
        submit_item_form(driver)
        click_dialog_button(driver, "Confirm Add New Item?", "Cancel")
        time.sleep(2.5)  # longer than one inventory refresh
        assert not driver.find_elements(By.XPATH, row_xpath(name)), "Item was created after Cancel"
        return "No item created after Cancel"

    try:
        run_case(driver, excel_reporter, body, **meta(
            "ADM-010", *INVENTORY, "Cancelling the add creates nothing",
            ["1. Fill the form.", "2. Click Add Item, then Cancel."], name, "No new row", "AdminDashboard"))
    finally:
        delete_if_present(driver, name)


def test_adm011_edit_item(driver, admin_url, excel_reporter):
    name = new_item_name()

    def body():
        login_admin(driver, admin_url)
        add_item(driver, name, "25", "10")
        click_row_action(driver, "Edit", name)
        wait_visible(driver, "//h3[normalize-space()='Edit Kiosk Item']", "edit form")
        set_field(driver, "price", "30")
        set_field(driver, "stock", "5")
        submit_item_form(driver)
        click_dialog_button(driver, "Confirm Item Update?", "Update Item")
        wait_for_banner(driver, "Item updated successfully.")
        wait_visible(driver, f"{row_xpath(name)}[td[3][contains(., '30.00')]][td[4][normalize-space()='5']]",
                     "updated price and stock")
        return "Item updated to price 30.00, stock 5"

    try:
        run_case(driver, excel_reporter, body, **meta(
            "ADM-011", *INVENTORY, "Edit an item", ["1. Add an item.", "2. Edit price and stock.", "3. Confirm."],
            f"{name}: 30.00, stock 5", "'Item updated successfully.' and new values", "AdminDashboard"))
    finally:
        delete_if_present(driver, name)


def test_adm012_cancel_delete(driver, admin_url, excel_reporter):
    name = new_item_name()

    def body():
        login_admin(driver, admin_url)
        add_item(driver, name)
        click_row_action(driver, "Delete", name)
        click_dialog_button(driver, "Delete Kiosk Item?", "Cancel")
        time.sleep(2.5)
        wait_visible(driver, row_xpath(name), "item after Cancel")
        return "Item kept after Cancel"

    try:
        run_case(driver, excel_reporter, body, **meta(
            "ADM-012", *INVENTORY, "Cancelling delete keeps the item",
            ["1. Add an item.", "2. Click Delete, then Cancel."], name, "Item remains", "AdminDashboard"))
    finally:
        delete_if_present(driver, name)


def test_adm013_delete_item(driver, admin_url, excel_reporter):
    name = new_item_name()

    def body():
        login_admin(driver, admin_url)
        add_item(driver, name)
        delete_item(driver, name)
        wait_for_banner(driver, "Item deleted.")
        return "'Item deleted.' and row removed"

    try:
        run_case(driver, excel_reporter, body, **meta(
            "ADM-013", *INVENTORY, "Delete an item", ["1. Add an item.", "2. Click Delete and confirm."],
            name, "Item removed", "AdminDashboard"))
    finally:
        delete_if_present(driver, name)


def test_adm014_wallet_window(driver, admin_url, excel_reporter):
    def body():
        login_admin(driver, admin_url)
        open_wallet_requests(driver)
        for label in ("All Requests", "Pending Only"):
            button = wait_visible(driver, f"//button[starts-with(normalize-space(), '{label}')]", label)
            scroll_and_click(driver, button)
            time.sleep(1)
            assert not visible(driver, "//div[contains(., 'Failed to load wallet requests') and not(div)]"), "Load error"
        close = "//button[@aria-label='Close wallet requests modal']"
        scroll_and_click(driver, wait_visible(driver, close, "close button"))
        assert not visible(driver, WALLET_TITLE), "Window did not close"
        return "Opened, switched filters and closed without errors"

    run_case(driver, excel_reporter, body, **meta(
        "ADM-014", *WALLET, "Open wallet requests and switch filters",
        ["1. Click Wallet Requests.", "2. Click All Requests, then Pending Only.", "3. Close."],
        f"PIN length = {len(ADMIN_PIN)}", "Window works without errors", "AdminDashboard"))
