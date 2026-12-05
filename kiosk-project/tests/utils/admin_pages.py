"""Page actions for the admin app (AdminLoginScreen and AdminDashboard)."""
import os
import random

from PIL import Image
from selenium.common.exceptions import (
    ElementClickInterceptedException,
    StaleElementReferenceException,
)
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import Select, WebDriverWait

from utils.driver_factory import EVIDENCE_DIR
from utils.ui import click_dialog_button, scroll_and_click, visible, wait_for_outcome, wait_visible

ADMIN_PIN = os.getenv("ADMIN_PIN", "8633")
ADMIN_URL = os.getenv("ADMIN_URL", "http://localhost:5174")
LOGIN_HEADING = "//h2[normalize-space()='Admin Login']"
DASHBOARD_HEADING = "//h2[normalize-space()='Admin Inventory']"
PIN_ERROR = "//p[normalize-space()='Incorrect PIN. Access Denied.']"
WALLET_BUTTON = "//button[starts-with(@aria-label, 'Wallet Requests')]"
WALLET_TITLE = "//h3[normalize-space()='Wallet Top-Up & Withdraw Verification']"


def open_admin(driver, admin_url):
    driver.get(admin_url)
    wait_visible(driver, LOGIN_HEADING, f"'Admin Login' at {admin_url} (is the admin app running there?)")


def enter_pin(driver, pin: str, press_enter: bool = False):
    """Tap the PIN boxes, then type on the keypad. Four digits submit by themselves."""
    scroll_and_click(driver, wait_visible(driver, "//div[@title='Click to enter PIN']", "PIN boxes"))
    scroll_and_click(driver, wait_visible(driver, "//button[normalize-space()='Clear']", "'Clear' key"))
    for digit in pin:
        scroll_and_click(driver, wait_visible(driver, f"//button[normalize-space()='{digit}']", f"key {digit}"))
    if press_enter:
        scroll_and_click(driver, wait_visible(driver, "//button[starts-with(normalize-space(), 'ENTER')]", "'ENTER' key"))


def login_admin(driver, admin_url):
    open_admin(driver, admin_url)
    enter_pin(driver, ADMIN_PIN)
    name, element = wait_for_outcome(driver, {"dashboard": DASHBOARD_HEADING, "denied": PIN_ERROR})
    assert name == "dashboard", f"Admin login failed: {element.text}"


# ----- Inventory -----------------------------------------------------------

def new_item_name() -> str:
    return f"AUTOTEST Pin {random.randint(100000, 999999)}"


def row_xpath(name: str) -> str:
    return f"//tbody/tr[td[1][normalize-space()='{name}']]"


def set_field(driver, field: str, value: str):
    element = wait_visible(driver, f"//input[@name='{field}']", f"'{field}' field")
    scroll_and_click(driver, element)
    driver.execute_script("arguments[0].select();", element)  # replace whatever is there
    element.send_keys(value if value else Keys.BACKSPACE)
    return element


def sample_image() -> str:
    os.makedirs(EVIDENCE_DIR, exist_ok=True)
    path = os.path.abspath(os.path.join(EVIDENCE_DIR, "sample_item.png"))
    if not os.path.exists(path):
        Image.new("RGB", (64, 64), (143, 11, 11)).save(path)
    return path


def fill_item_form(driver, name: str, price: str, stock: str, category: str = "Pins"):
    set_field(driver, "name", name)
    Select(driver.find_element(By.NAME, "category")).select_by_value(category)
    set_field(driver, "price", price)
    set_field(driver, "stock", stock)
    driver.find_element(By.ID, "adminImageUpload").send_keys(sample_image())
    wait_visible(driver, "//img[@alt='Preview']", "image preview")


def submit_item_form(driver):
    scroll_and_click(driver, wait_visible(driver, "//form//button[@type='submit']", "form submit button"))


def wait_for_banner(driver, success_text: str):
    name, element = wait_for_outcome(
        driver,
        {
            "ok": f"//div[normalize-space()='{success_text}']",
            "error": "//header/following-sibling::div[contains(@style, 'rgb(253, 232, 232)')]",
        },
    )
    assert name == "ok", f"Admin showed an error: {element.text}"


def add_item(driver, name: str, price: str = "25", stock: str = "10"):
    fill_item_form(driver, name, price, stock)
    submit_item_form(driver)
    click_dialog_button(driver, "Confirm Add New Item?", "Add Item")
    wait_for_banner(driver, "Item added successfully.")
    wait_visible(driver, row_xpath(name), f"row for '{name}'")


def click_row_action(driver, action: str, name: str):
    xpath = f"//button[@aria-label='{action} {name}']"
    scroll_and_click(driver, wait_visible(driver, xpath, f"'{action}' button for '{name}'"))


def wait_row_gone(driver, name: str):
    WebDriverWait(driver, 10).until(
        lambda d: not d.find_elements(By.XPATH, row_xpath(name)), f"'{name}' is still listed"
    )


def delete_item(driver, name: str):
    click_row_action(driver, "Delete", name)
    click_dialog_button(driver, "Delete Kiosk Item?", "Delete")
    wait_row_gone(driver, name)


def delete_if_present(driver, name: str):
    """Clean up test data. Never hides the real test result."""
    try:
        for button in visible(driver, "//button[normalize-space()='Cancel']"):
            scroll_and_click(driver, button)
        if driver.find_elements(By.XPATH, row_xpath(name)):
            delete_item(driver, name)
    except Exception as exc:  # noqa: BLE001 - cleanup only
        print(f"Could not remove test item '{name}': {exc}")


# ----- Wallet requests -----------------------------------------------------

def open_wallet_requests(driver):
    scroll_and_click(driver, wait_visible(driver, WALLET_BUTTON, "'Wallet Requests' button"))
    wait_visible(driver, WALLET_TITLE, "wallet verification window")


def pending_row_xpath(school_id: str) -> str:
    return f"//tbody/tr[td[2][normalize-space()='{school_id}']][.//button[normalize-space()='Approve']]"


def click_request_button(driver, school_id: str, label: str):
    """The table refreshes every 2 seconds, so retry if the row is redrawn."""

    def _click(d):
        buttons = visible(d, f"{pending_row_xpath(school_id)}//button[normalize-space()='{label}']")
        if not buttons:
            return False
        scroll_and_click(d, buttons[0])
        return True

    WebDriverWait(
        driver, 15, ignored_exceptions=(StaleElementReferenceException, ElementClickInterceptedException)
    ).until(_click, f"No pending request with '{label}' for School ID {school_id}")


def decide_request(driver, school_id: str, label: str) -> str:
    """label is 'Approve' or 'Reject'. Returns the feedback text shown by the admin."""
    click_request_button(driver, school_id, label)
    click_dialog_button(driver, f"{label} Wallet Request?", label)
    word = "approved" if label == "Approve" else "rejected"
    return wait_visible(driver, f"//div[starts-with(normalize-space(), 'Request #') and contains(., '{word}')]",
                        f"'{word}' feedback").text
