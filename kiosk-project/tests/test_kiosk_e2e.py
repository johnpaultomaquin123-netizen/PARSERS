import os
import random
import re
import time

import pytest
from selenium.common.exceptions import StaleElementReferenceException
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

from utils.ui import (
    capture_evidence,
    click_dialog_button,
    describe_error,
    dialog_title_xpath,
    run_case,
    scroll_and_click,
    visible,
    wait_for_outcome,
    wait_visible,
)

VALID_SCHOOL_ID = os.getenv("KIOSK_SCHOOL_ID", "7230489")
UNREGISTERED_SCHOOL_ID = "1234567"  # 7 digits, not in the database


def generate_fresh_school_id() -> str:
    return "9" + "".join(str(random.randint(0, 9)) for _ in range(6))


def click_button_by_text(driver, wait, text: str, exact: bool = False, timeout: int = 10):
    local_wait = WebDriverWait(driver, timeout)
    target = text.strip().lower()
    if exact:
        xpath = (
            f"//button[translate(normalize-space(.), "
            f"'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz') = '{target}']"
        )
    else:
        xpath = (
            f"//button[contains(translate(normalize-space(.), "
            f"'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), '{target}')]"
        )
    buttons = local_wait.until(
        lambda d: [b for b in d.find_elements(By.XPATH, xpath) if b.is_displayed() and b.get_attribute("disabled") is None]
    )
    btn = buttons[-1]
    scroll_and_click(driver, btn)
    return btn


def reset_and_open_app(driver, base_url, timeout: int = 12):
    # A short window lets the on-screen keypad cover the Login button and page header.
    size = driver.get_window_size()
    if size["width"] < 1366 or size["height"] < 900:
        driver.set_window_size(1366, 900)
    driver.get(base_url)
    driver.execute_script("window.localStorage.clear(); window.sessionStorage.clear();")
    driver.get(base_url)
    wait = WebDriverWait(driver, timeout)

    tap_order = wait.until(
        EC.element_to_be_clickable((By.XPATH, "//button[.//img[@alt='Tap to Order']]"))
    )
    scroll_and_click(driver, tap_order)
    return wait


def go_to_login(driver, base_url):
    wait = reset_and_open_app(driver, base_url)
    click_button_by_text(driver, wait, "Login", exact=True)
    wait.until(EC.presence_of_element_located((By.ID, "school-id-input")))
    return wait


def go_to_register(driver, base_url):
    wait = reset_and_open_app(driver, base_url)
    click_button_by_text(driver, wait, "Register", exact=True)
    wait.until(EC.presence_of_element_located((By.ID, "register-school-id-input")))
    return wait


def enter_school_id_on_keypad(driver, wait, input_id: str, school_id: str, press_enter: bool = True):
    id_field = wait.until(EC.element_to_be_clickable((By.ID, input_id)))
    scroll_and_click(driver, id_field)

    clear_btn = wait_visible(driver, "//button[normalize-space()='Clear']", "keypad 'Clear' key")
    scroll_and_click(driver, clear_btn)

    for digit in school_id:
        digit_btn = wait.until(
            EC.element_to_be_clickable((By.XPATH, f"//button[normalize-space()='{digit}']")),
            f"Timed out waiting for keypad digit '{digit}'",
        )
        scroll_and_click(driver, digit_btn)

    typed = driver.find_element(By.ID, input_id).get_attribute("value")
    assert typed == school_id, f"Keypad entered '{typed}', expected '{school_id}'"

    if press_enter:
        enter_btn = wait_visible(
            driver, "//button[starts-with(normalize-space(), 'ENTER')]", "keypad 'ENTER' key"
        )
        scroll_and_click(driver, enter_btn)


def click_login_button(driver) -> bool:
    """Click the form's Login button. Returns False if ENTER already left the screen."""
    try:
        if visible(driver, "//button[starts-with(normalize-space(), 'ENTER')]"):
            # Keypad is still open and can cover the button; clicking the heading closes it.
            for heading in visible(driver, "//main/h2[normalize-space()='Login']"):
                scroll_and_click(driver, heading)
        buttons = visible(driver, "//form//button[@type='submit' and normalize-space()='Login']")
        if not buttons:
            return False
        scroll_and_click(driver, buttons[0])
        return True
    except StaleElementReferenceException:
        return False


def enter_school_id_and_login(driver, wait, school_id: str) -> bool:
    enter_school_id_on_keypad(driver, wait, "school-id-input", school_id, press_enter=True)
    return click_login_button(driver)


def wait_for_catalog(driver, timeout: int = 15):
    name, element = wait_for_outcome(
        driver,
        {"catalog": "//button[@aria-label='Show Cart']", "login error": "//main/p"},
        timeout,
    )
    assert name == "catalog", f"Login failed: {element.text}"
    return element


def login_to_catalog(driver, base_url, school_id=VALID_SCHOOL_ID):
    wait = go_to_login(driver, base_url)
    enter_school_id_and_login(driver, wait, school_id)
    wait_for_catalog(driver, timeout=15)
    return wait


def close_floating_modal(driver):
    """Close the Cart/Rewards pop-up. The catalog stays in the DOM behind it."""
    xpath = "//div[contains(@class, 'float-modal')]/button[@aria-label='Close']"
    buttons = visible(driver, xpath)
    if buttons:
        scroll_and_click(driver, buttons[0])
        WebDriverWait(driver, 10).until(
            EC.invisibility_of_element_located((By.XPATH, xpath)), "Pop-up did not close"
        )


def parse_peso(text: str) -> float:
    match = re.search(r"\u20b1\s*([\d,]+(?:\.\d+)?)", text)
    assert match, f"No peso amount in '{text}'"
    return float(match.group(1).replace(",", ""))


def read_wallet_balance(driver) -> float:
    pill = wait_visible(
        driver, "//button[@title='Top up or withdraw wallet balance']", "wallet pill"
    )
    return parse_peso(pill.text)


def add_first_in_stock_item_to_cart(driver, wait, open_cart_after: bool = True, max_price=None):
    close_floating_modal(driver)

    # The catalog opens on a welcome banner; products appear only after picking a category.
    category_css = (By.CSS_SELECTOR, "aside button.png-cat-btn")
    wait.until(EC.presence_of_element_located(category_css))

    for index in range(len(driver.find_elements(*category_css))):
        scroll_and_click(driver, driver.find_elements(*category_css)[index])

        for card in driver.find_elements(By.CSS_SELECTOR, ".merch-card"):
            text = card.text
            stock = re.search(r"Qty:\s*(\d+)", text)
            if not stock or int(stock.group(1)) <= 0:
                continue
            if max_price is not None and parse_peso(text) > max_price:
                continue

            scroll_and_click(driver, card)
            add_btn = wait_visible(
                driver, "//button[contains(normalize-space(), 'Add to cart')]", "'Add to cart'"
            )
            scroll_and_click(driver, add_btn)
            click_dialog_button(driver, "Confirm Add to Cart", "Confirm")

            if open_cart_after:
                click_dialog_button(driver, "Added to Cart!", "Go to Cart for Checkout")
                wait_visible(driver, "//h2[normalize-space()='MY CART']", "MY CART")
            else:
                click_dialog_button(driver, "Added to Cart!", "Select More")
            return

    limit = "" if max_price is None else f" priced at or below the wallet balance ({max_price:.2f})"
    raise RuntimeError(f"No in-stock item{limit} could be added to cart.")


def login_and_add_item_to_cart(driver, base_url, school_id=VALID_SCHOOL_ID):
    wait = login_to_catalog(driver, base_url, school_id=school_id)
    add_first_in_stock_item_to_cart(driver, wait, open_cart_after=True)
    return wait


TAP_TO_ORDER_XPATH = "//button[.//img[@alt='Tap to Order']]"


def logout(driver):
    button = wait_visible(driver, "//button[contains(@class, 'logout-pill-btn')]", "'Logout' button")
    scroll_and_click(driver, button)
    click_dialog_button(driver, "Logout?", "Logout")
    wait_visible(driver, TAP_TO_ORDER_XPATH, "welcome screen after logout")


def claim_purchase_reward(driver) -> str:
    """On an open RewardsScreen, claim one purchase reward through both of its modals."""
    buttons = visible(driver, "//button[normalize-space()='Claim']")
    if not buttons:
        return "no claimable purchase reward was listed"
    label = buttons[0].find_element(By.XPATH, "./preceding-sibling::div/p[1]").text
    category = label.split(" Reward (")[0].strip()
    scroll_and_click(driver, buttons[0])
    click_dialog_button(driver, f"Claim {category} Reward?", "Claim Points")
    name, element = wait_for_outcome(
        driver,
        {
            "claimed": dialog_title_xpath("Reward Claimed!"),
            "failed": f"{dialog_title_xpath('Claim Failed')}/following-sibling::p",
        },
    )
    assert name == "claimed", f"Claim Failed: {element.text}"
    click_dialog_button(driver, "Reward Claimed!", "OK")
    return f"claimed {category} purchase reward"


def return_home_and_claim_reward(driver, wait, school_id=VALID_SCHOOL_ID) -> str:
    click_button_by_text(driver, wait, "Back to Home", exact=True)
    # No storage reset here: the pending reward from this order must survive.
    tap_order = wait_visible(driver, TAP_TO_ORDER_XPATH, "welcome screen")
    scroll_and_click(driver, tap_order)
    click_button_by_text(driver, wait, "Login", exact=True)
    enter_school_id_and_login(driver, wait, school_id)
    wait_for_catalog(driver)
    open_rewards(driver, wait)
    result = claim_purchase_reward(driver)
    close_floating_modal(driver)
    return result


REWARD_POINTS_XPATH = "//p[normalize-space()='Available Reward Points']/following-sibling::h3"


def wait_for_rewards_loaded(driver, timeout: int = 12):
    time.sleep(0.5)  # let RewardsScreen start its fetch before checking for 'Syncing...'
    WebDriverWait(driver, timeout).until(
        lambda d: not visible(d, "//p[normalize-space()='Syncing...']"),
        "Rewards data never finished syncing",
    )
    errors = visible(driver, f"{dialog_title_xpath('Unable to Load Rewards')}/following-sibling::p")
    assert not errors, f"Unable to Load Rewards: {errors[0].text}"


def open_rewards(driver, wait):
    pill = wait.until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(normalize-space(.), 'pts.')]"))
    )
    scroll_and_click(driver, pill)
    wait_visible(driver, "//h2[contains(., 'REWARDS')]", "RewardsScreen")
    wait_for_rewards_loaded(driver)


def read_reward_points(driver) -> int:
    text = wait_visible(driver, REWARD_POINTS_XPATH, "reward points").text
    return int(re.sub(r"\D", "", text) or 0)


def test_tc001_login_rejects_incomplete_school_id(driver, base_url, excel_reporter):
    tc_id = "TC-001"
    steps = [
        "1. Tap 'Tap to Order' on WelcomeScreen, then click 'Login' on AuthScreen.",
        "2. Enter '1234' on keypad, press 'ENTER ↵', then click 'Login'.",
    ]
    try:
        wait = go_to_login(driver, base_url)
        enter_school_id_and_login(driver, wait, "1234")

        err_el = wait_visible(
            driver,
            "//p[normalize-space()='School ID must be exactly 7 digits.']",
            "School ID validation message",
        )
        actual = f"Validation message displayed: '{err_el.text}'"
        shot = capture_evidence(driver, tc_id)
        excel_reporter.record_test_case(
            scenario_id="TS-001",
            scenario_desc="Verify Student Login & Keypad Validation",
            tc_id=tc_id,
            tc_desc="Reject School ID that is not 7 digits",
            steps=steps,
            preconditions="Kiosk frontend running at http://localhost:5173",
            test_data="School ID = 1234",
            post_conditions="Remains on LoginScreen",
            expected_result="Displays 'School ID must be exactly 7 digits.'",
            actual_result=actual,
            status="Pass",
            location="LoginScreen",
            screenshot_path=shot,
        )
    except Exception as exc:
        shot = capture_evidence(driver, tc_id)
        excel_reporter.record_test_case(
            scenario_id="TS-001",
            scenario_desc="Verify Student Login & Keypad Validation",
            tc_id=tc_id,
            tc_desc="Reject School ID that is not 7 digits",
            steps=steps,
            preconditions="Kiosk frontend running at http://localhost:5173",
            test_data="School ID = 1234",
            post_conditions="Test failed",
            expected_result="Displays 'School ID must be exactly 7 digits.'",
            actual_result=describe_error(exc),
            status="Fail",
            location="LoginScreen",
            screenshot_path=shot,
        )
        raise


def test_tc002_valid_login_opens_catalog(driver, base_url, excel_reporter):
    tc_id = "TC-002"
    steps = [
        "1. Tap 'Tap to Order' on WelcomeScreen, then click 'Login' on AuthScreen.",
        f"2. Enter '{VALID_SCHOOL_ID}' on keypad, press 'ENTER ↵', then click 'Login'.",
        "3. Click 'Logout' and confirm in the 'Logout?' dialog.",
    ]
    try:
        login_to_catalog(driver, base_url, school_id=VALID_SCHOOL_ID)
        shot = capture_evidence(driver, tc_id)
        logout(driver)
        actual = f"Logged in with {VALID_SCHOOL_ID}, opened Catalog, and logged out via confirmation."
        excel_reporter.record_test_case(
            scenario_id="TS-001",
            scenario_desc="Verify Student Login & Keypad Validation",
            tc_id=tc_id,
            tc_desc="Authenticate valid 7-digit School ID into Catalog",
            steps=steps,
            preconditions=f"Student {VALID_SCHOOL_ID} exists; API running at localhost:5099",
            test_data=f"School ID = {VALID_SCHOOL_ID}",
            post_conditions="Logged out, welcome screen displayed",
            expected_result="CatalogView displayed, then logout succeeds",
            actual_result=actual,
            status="Pass",
            location="LoginScreen -> Catalog",
            screenshot_path=shot,
        )
    except Exception as exc:
        shot = capture_evidence(driver, tc_id)
        excel_reporter.record_test_case(
            scenario_id="TS-001",
            scenario_desc="Verify Student Login & Keypad Validation",
            tc_id=tc_id,
            tc_desc="Authenticate valid 7-digit School ID into Catalog",
            steps=steps,
            preconditions=f"Student {VALID_SCHOOL_ID} exists; API running at localhost:5099",
            test_data=f"School ID = {VALID_SCHOOL_ID}",
            post_conditions="Test failed",
            expected_result="CatalogView displayed, then logout succeeds",
            actual_result=describe_error(exc),
            status="Fail",
            location="LoginScreen -> Catalog",
            screenshot_path=shot,
        )
        raise


@pytest.mark.parametrize(
    "tc_id,payment_method,expected_badge,expected_total_label",
    [
        ("TC-003", "Wallet", "Wallet Receipt · Paid", "Total Paid"),
        ("TC-004", "Cash", "Cash Slip · Pay at Office", "Total Due (Cash)"),
    ],
)
def test_checkout_payment_methods_and_receipts(
    driver,
    base_url,
    excel_reporter,
    tc_id,
    payment_method,
    expected_badge,
    expected_total_label,
):
    steps = [
        f"1. Log in as '{VALID_SCHOOL_ID}' and add an in-stock item to cart.",
        f"2. Select '{payment_method}' in MY CART and click Checkout.",
        "3. Click 'Confirm Checkout', click OK on 'Check out success', and verify receipt.",
        "4. Click 'Back to Home', log in again, and claim the purchase reward if listed ('Claim Points', then OK).",
    ]
    try:
        wait = login_to_catalog(driver, base_url, school_id=VALID_SCHOOL_ID)
        max_price = read_wallet_balance(driver) if payment_method == "Wallet" else None
        add_first_in_stock_item_to_cart(driver, wait, open_cart_after=True, max_price=max_price)
        click_button_by_text(driver, wait, payment_method, exact=True)
        click_button_by_text(driver, wait, "Checkout", exact=True)

        name, element = wait_for_outcome(
            driver,
            {
                "confirm": dialog_title_xpath("Confirm Checkout"),
                "blocked": "//div[starts-with(normalize-space(text()), 'Insufficient wallet balance')]",
            },
        )
        assert name == "confirm", f"Checkout blocked: {element.text}"
        click_dialog_button(driver, "Confirm Checkout", "Confirm Checkout")

        name, element = wait_for_outcome(
            driver,
            {
                "success": dialog_title_xpath("Check out success"),
                "failed": f"{dialog_title_xpath('Checkout Failed')}/following-sibling::p",
            },
        )
        assert name == "success", f"Checkout Failed: {element.text}"
        click_dialog_button(driver, "Check out success", "OK")

        badge_el = wait_visible(
            driver, f"//div[normalize-space()='{expected_badge}']", f"badge '{expected_badge}'"
        )
        total_el = wait_visible(
            driver,
            f"//span[normalize-space()='{expected_total_label}']/parent::div",
            f"'{expected_total_label}' row",
        )
        total_text = " ".join(total_el.text.split())
        badge_text = badge_el.text
        shot = capture_evidence(driver, tc_id)
        reward = return_home_and_claim_reward(driver, wait)
        actual = f"Rendered '{badge_text}' with '{total_text}'; {reward}."
        excel_reporter.record_test_case(
            scenario_id="TS-002",
            scenario_desc="Verify Cart Checkout & Payment-Specific Receipts",
            tc_id=tc_id,
            tc_desc=f"Complete checkout via {payment_method} and verify {expected_badge}",
            steps=steps,
            preconditions="Backend (5099) and Frontend (5173) running; item in stock",
            test_data=f"School ID = {VALID_SCHOOL_ID}, Payment Method = {payment_method}",
            post_conditions="Receipt verified, returned home, rewards checked",
            expected_result=f"Displays '{expected_badge}' and '{expected_total_label}'",
            actual_result=actual,
            status="Pass",
            location=f"Cart -> ReceiptScreen ({payment_method})",
            screenshot_path=shot,
        )
    except Exception as exc:
        shot = capture_evidence(driver, tc_id)
        excel_reporter.record_test_case(
            scenario_id="TS-002",
            scenario_desc="Verify Cart Checkout & Payment-Specific Receipts",
            tc_id=tc_id,
            tc_desc=f"Complete checkout via {payment_method} and verify {expected_badge}",
            steps=steps,
            preconditions="Backend (5099) and Frontend (5173) running",
            test_data=f"School ID = {VALID_SCHOOL_ID}, Payment Method = {payment_method}",
            post_conditions="Test failed",
            expected_result=f"Displays '{expected_badge}'",
            actual_result=describe_error(exc),
            status="Fail",
            location=f"Cart -> ReceiptScreen ({payment_method})",
            screenshot_path=shot,
        )
        raise


def test_tc005_rewards_voucher_redeem_and_use_in_cart(driver, base_url, excel_reporter):
    tc_id = "TC-005"
    steps = [
        f"1. Log in as '{VALID_SCHOOL_ID}' and open RewardsScreen via the 'pts.' pill.",
        "2. Redeem a voucher if points allow (confirm in dialog), then click 'Use in Cart' if a voucher exists.",
        "3. Add an item if the cart is empty, open MY CART, and expand 'Merchandise discount'.",
    ]
    try:
        wait = login_to_catalog(driver, base_url, school_id=VALID_SCHOOL_ID)
        open_rewards(driver, wait)

        redeemed = False
        redeem_btns = visible(driver, "//button[normalize-space()='Redeem' and not(@disabled)]")
        if redeem_btns:
            scroll_and_click(driver, redeem_btns[0])
            click_dialog_button(driver, "Confirm Voucher Redemption", "Redeem")
            name, element = wait_for_outcome(
                driver,
                {
                    "redeemed": dialog_title_xpath("Voucher Redeemed!"),
                    "failed": f"{dialog_title_xpath('Redemption Failed')}/following-sibling::p",
                },
            )
            assert name == "redeemed", f"Redemption Failed: {element.text}"
            click_dialog_button(driver, "Voucher Redeemed!", "OK")
            wait_for_rewards_loaded(driver)
            redeemed = True

        voucher_title = None
        use_btns = visible(driver, "//button[normalize-space()='Use in Cart' and not(@disabled)]")
        assert use_btns or not redeemed, "Redeemed voucher has no 'Use in Cart' button"
        if use_btns:
            label = use_btns[0].find_element(By.XPATH, "./preceding-sibling::div/p[1]").text
            voucher_title = label.rsplit(" (", 1)[0].strip()
            scroll_and_click(driver, use_btns[0])
            wait_visible(driver, "//h2[normalize-space()='MY CART']", "MY CART after 'Use in Cart'")
        else:
            close_floating_modal(driver)

        # The cart starts empty (storage is cleared), and an empty cart has no discount section.
        add_first_in_stock_item_to_cart(driver, wait, open_cart_after=True)

        discount_toggle = wait_visible(
            driver, "//button[contains(., 'Merchandise discount')]", "'Merchandise discount' toggle"
        )
        scroll_and_click(driver, discount_toggle)
        assert discount_toggle.get_attribute("aria-expanded") == "true", "Discount section did not open"

        if voucher_title:
            voucher_btn = wait_visible(
                driver,
                f'//button[@aria-pressed and .//span[normalize-space()="{voucher_title}"]]',
                f"voucher '{voucher_title}' in MY CART",
            )
            assert voucher_btn.get_attribute("aria-pressed") == "true", "Voucher is not selected in MY CART"
            discount = wait_visible(
                driver,
                "//span[normalize-space()='Merchandise discount' and not(ancestor::button)]"
                "/following-sibling::span",
                "discount amount",
            ).text
            outcome = f"voucher '{voucher_title}' selected in MY CART, discount shown {discount}"
        else:
            wait_visible(
                driver,
                "//button[@aria-pressed]/span[@aria-hidden='true']"
                " | //div[contains(text(), 'No unused vouchers available from Rewards.')]",
                "voucher options or empty-voucher message",
            )
            outcome = "no usable voucher on this account, so applying a voucher was NOT exercised"

        actual = f"Redeemed={redeemed}; {outcome}."
        shot = capture_evidence(driver, tc_id)
        excel_reporter.record_test_case(
            scenario_id="TS-003",
            scenario_desc="Verify Rewards Vouchers & Cart Discount Flow",
            tc_id=tc_id,
            tc_desc="Redeem/use voucher from RewardsScreen and inspect discount in non-empty MY CART",
            steps=steps,
            preconditions="Backend (5099) and Frontend (5173) running",
            test_data=f"School ID = {VALID_SCHOOL_ID}",
            post_conditions="Voucher checked and MY CART discount section displayed",
            expected_result="MY CART displays Merchandise discount options; a used voucher is pre-selected",
            actual_result=actual,
            status="Pass",
            location="Catalog -> RewardsScreen -> CartView",
            screenshot_path=shot,
        )
    except Exception as exc:
        shot = capture_evidence(driver, tc_id)
        excel_reporter.record_test_case(
            scenario_id="TS-003",
            scenario_desc="Verify Rewards Vouchers & Cart Discount Flow",
            tc_id=tc_id,
            tc_desc="Redeem/use voucher from RewardsScreen and inspect discount in non-empty MY CART",
            steps=steps,
            preconditions="Backend (5099) and Frontend (5173) running",
            test_data=f"School ID = {VALID_SCHOOL_ID}",
            post_conditions="Test failed",
            expected_result="MY CART displays Merchandise discount options; a used voucher is pre-selected",
            actual_result=describe_error(exc),
            status="Fail",
            location="Catalog -> RewardsScreen -> CartView",
            screenshot_path=shot,
        )
        raise


def test_tc006_wallet_request_requires_admin_approval(driver, base_url, excel_reporter):
    tc_id = "TC-006"
    steps = [
        f"1. Log in as '{VALID_SCHOOL_ID}' and open Wallet modal via the '💳' pill.",
        "2. Select '+50', click 'Confirm Top Up', then 'Confirm Top Up' again in the confirmation dialog.",
        "3. Click 'OK' on 'Request Submitted' and verify 'Waiting for Admin Approval' is shown.",
        "4. Click 'Hide Waiting Modal' and close the wallet.",
    ]
    try:
        wait = login_to_catalog(driver, base_url, school_id=VALID_SCHOOL_ID)

        wallet_pill = wait_visible(
            driver, "//button[@title='Top up or withdraw wallet balance']", "wallet pill"
        )
        scroll_and_click(driver, wallet_pill)

        plus_50 = wait.until(
            EC.element_to_be_clickable((By.XPATH, "//button[normalize-space()='+50']"))
        )
        scroll_and_click(driver, plus_50)

        submit_btn = wait_visible(
            driver, "//form//button[@type='submit' and normalize-space()='Confirm Top Up']",
            "'Confirm Top Up' button",
        )
        scroll_and_click(driver, submit_btn)
        click_dialog_button(driver, "Confirm Top Up Request", "Confirm Top Up")

        name, element = wait_for_outcome(
            driver,
            {
                "submitted": dialog_title_xpath("Request Submitted"),
                "failed": f"{dialog_title_xpath('Request Failed')}/following-sibling::p",
            },
        )
        assert name == "submitted", f"Request Failed: {element.text}"
        click_dialog_button(driver, "Request Submitted", "OK")

        waiting_el = wait_visible(
            driver, dialog_title_xpath("Waiting for Admin Approval"), "pending approval modal"
        )
        pending_text = waiting_el.find_element(By.XPATH, "./following-sibling::p").text
        assert "50.00" in pending_text, f"Unexpected pending message: {pending_text}"
        actual = (
            f"Submitted top-up and verified '{waiting_el.text}': {pending_text}"
        )
        shot = capture_evidence(driver, tc_id)
        click_dialog_button(driver, "Waiting for Admin Approval", "Hide Waiting Modal")
        close_wallet = "//button[@aria-label='Close wallet modal']"
        scroll_and_click(driver, wait_visible(driver, close_wallet, "wallet close button"))
        WebDriverWait(driver, 10).until(
            EC.invisibility_of_element_located((By.XPATH, close_wallet)), "Wallet did not close"
        )
        excel_reporter.record_test_case(
            scenario_id="TS-004",
            scenario_desc="Verify Wallet Top-Up / Withdraw & Admin Approval Gate",
            tc_id=tc_id,
            tc_desc="Click Confirm Top Up and verify Waiting for Admin Approval state",
            steps=steps,
            preconditions="Backend (5099) and Frontend (5173) running",
            test_data=f"School ID = {VALID_SCHOOL_ID}, Top-Up = +50",
            post_conditions="Request remains pending admin approval",
            expected_result="Clicks Confirm Top Up and displays 'Waiting for Admin Approval'",
            actual_result=actual,
            status="Pass",
            location="Catalog -> WalletBalance Modal",
            screenshot_path=shot,
        )
    except Exception as exc:
        shot = capture_evidence(driver, tc_id)
        excel_reporter.record_test_case(
            scenario_id="TS-004",
            scenario_desc="Verify Wallet Top-Up / Withdraw & Admin Approval Gate",
            tc_id=tc_id,
            tc_desc="Click Confirm Top Up and verify Waiting for Admin Approval state",
            steps=steps,
            preconditions="Backend (5099) and Frontend (5173) running",
            test_data=f"School ID = {VALID_SCHOOL_ID}, Top-Up = +50",
            post_conditions="Test failed",
            expected_result="Clicks Confirm Top Up and displays 'Waiting for Admin Approval'",
            actual_result=describe_error(exc),
            status="Fail",
            location="Catalog -> WalletBalance Modal",
            screenshot_path=shot,
        )
        raise


def test_tc007_cancel_order_in_cart(driver, base_url, excel_reporter):
    tc_id = "TC-007"
    steps = [
        f"1. Log in as '{VALID_SCHOOL_ID}' and add an in-stock item to MY CART.",
        "2. Click 'Cancel Order' in MY CART.",
        "3. Click 'Yes, Cancel', then 'Start Over' in the second dialog.",
        "4. Reopen MY CART and verify it is empty.",
    ]
    try:
        wait = login_and_add_item_to_cart(driver, base_url, school_id=VALID_SCHOOL_ID)
        click_button_by_text(driver, wait, "Cancel Order", exact=True)
        click_dialog_button(driver, "Cancel Order?", "Yes, Cancel")
        # App.jsx opens a second confirmation (onStartOver) after CartView's own dialog.
        click_dialog_button(driver, "Start Over?", "Start Over")

        WebDriverWait(driver, 10).until(
            EC.invisibility_of_element_located((By.XPATH, "//h2[normalize-space()='MY CART']")),
            "MY CART did not close after 'Start Over'",
        )
        click_button_by_text(driver, wait, "Show Cart", exact=True)
        wait_visible(driver, "//p[normalize-space()='Your cart is empty.']", "empty cart message")
        actual = "Confirmed 'Yes, Cancel' and 'Start Over'; reopened MY CART shows 'Your cart is empty.'"
        shot = capture_evidence(driver, tc_id)
        excel_reporter.record_test_case(
            scenario_id="TS-005",
            scenario_desc="Verify Order Cancellation Flow",
            tc_id=tc_id,
            tc_desc="Cancel order from MY CART and confirm via 'Yes, Cancel'",
            steps=steps,
            preconditions="Item added to MY CART",
            test_data=f"School ID = {VALID_SCHOOL_ID}",
            post_conditions="Order cancelled and cart cleared",
            expected_result="Order is cancelled and MY CART is empty",
            actual_result=actual,
            status="Pass",
            location="CartView -> Cancel Order Dialog",
            screenshot_path=shot,
        )
    except Exception as exc:
        shot = capture_evidence(driver, tc_id)
        excel_reporter.record_test_case(
            scenario_id="TS-005",
            scenario_desc="Verify Order Cancellation Flow",
            tc_id=tc_id,
            tc_desc="Cancel order from MY CART and confirm via 'Yes, Cancel'",
            steps=steps,
            preconditions="Item added to MY CART",
            test_data=f"School ID = {VALID_SCHOOL_ID}",
            post_conditions="Test failed",
            expected_result="Order is cancelled and MY CART is empty",
            actual_result=describe_error(exc),
            status="Fail",
            location="CartView -> Cancel Order Dialog",
            screenshot_path=shot,
        )
        raise


def test_tc008_register_invalid_then_valid_login_and_claim_welcome(driver, base_url, excel_reporter):
    tc_id = "TC-008"
    invalid_school_id = "123"
    new_school_id = generate_fresh_school_id()
    steps = [
        "1. Open RegisterScreen, enter invalid School ID '123', and submit to verify validation error.",
        f"2. Enter valid 7-digit School ID '{new_school_id}', select birth date, and click 'Register'.",
        f"3. Click OK on 'Registration Complete', log in with '{new_school_id}' (keypad 'ENTER ↵', then 'Login'), open RewardsScreen, and claim welcome bonus.",
    ]
    try:
        # Part A: Invalid registration input
        wait = go_to_register(driver, base_url)
        enter_school_id_on_keypad(driver, wait, "register-school-id-input", invalid_school_id, press_enter=True)
        click_button_by_text(driver, wait, "Register", exact=True)

        invalid_feedback = wait_visible(
            driver,
            "//p[normalize-space()='School ID must be exactly 7 digits.']",
            "School ID validation message",
        ).text

        # Part B: Register with fresh 7-digit ID and birth date
        wait = go_to_register(driver, base_url)
        enter_school_id_on_keypad(driver, wait, "register-school-id-input", new_school_id, press_enter=True)

        cal_btn = wait.until(EC.element_to_be_clickable((By.ID, "register-birthdate-btn")))
        scroll_and_click(driver, cal_btn)

        year_select = Select(
            wait.until(EC.presence_of_element_located((By.XPATH, "//select[@aria-label='Year']")))
        )
        year_select.select_by_value("2005")

        month_select = Select(
            wait.until(EC.presence_of_element_located((By.XPATH, "//select[@aria-label='Month']")))
        )
        month_select.select_by_value("0")

        day_15 = wait.until(
            EC.element_to_be_clickable((By.XPATH, "//button[normalize-space()='15']"))
        )
        scroll_and_click(driver, day_15)

        WebDriverWait(driver, 10).until(
            EC.text_to_be_present_in_element((By.ID, "register-birthdate-btn"), "January 15, 2005"),
            "Birth date was not applied",
        )
        click_button_by_text(driver, wait, "Register", exact=True)

        name, element = wait_for_outcome(
            driver,
            {"registered": dialog_title_xpath("Registration Complete"), "failed": "//main/p"},
        )
        assert name == "registered", f"Registration failed: {element.text}"
        click_dialog_button(driver, "Registration Complete", "OK")

        enter_school_id_and_login(driver, wait, new_school_id)
        wait_for_catalog(driver, timeout=15)

        # Open RewardsScreen and claim welcome bonus (a new account must be offered it)
        open_rewards(driver, wait)
        points_before = read_reward_points(driver)
        claim_xpath = "//button[starts-with(normalize-space(), 'Claim ') and contains(., 'pts')]"
        claim_btn = wait_visible(driver, claim_xpath, "welcome bonus claim button")
        scroll_and_click(driver, claim_btn)

        name, element = wait_for_outcome(
            driver,
            {
                "claimed": dialog_title_xpath("Welcome Bonus Claimed!"),
                "failed": f"{dialog_title_xpath('Claim Failed')}/following-sibling::p",
            },
        )
        assert name == "claimed", f"Claim Failed: {element.text}"
        click_dialog_button(driver, "Welcome Bonus Claimed!", "OK")

        points_after = read_reward_points(driver)
        assert points_after > points_before, f"Points did not increase ({points_before} -> {points_after})"
        assert not visible(driver, claim_xpath), "Welcome bonus can still be claimed"

        actual = (
            f"Invalid ID '{invalid_school_id}' rejected ('{invalid_feedback}'); "
            f"registered & logged in with new ID '{new_school_id}'; "
            f"welcome bonus claimed, points {points_before} -> {points_after}."
        )
        shot = capture_evidence(driver, tc_id)
        excel_reporter.record_test_case(
            scenario_id="TS-006",
            scenario_desc="Verify Student Registration, Login with New ID & Welcome Bonus Claim",
            tc_id=tc_id,
            tc_desc="Reject invalid registration input, register new ID, log in with new ID, and claim welcome bonus",
            steps=steps,
            preconditions="Backend (5099) and Frontend (5173) running",
            test_data=f"Invalid ID = {invalid_school_id}, New ID = {new_school_id}, Birth Date = 2005-01-15",
            post_conditions="Logged in with new ID and Rewards welcome bonus checked/claimed",
            expected_result="Invalid input rejected, new ID registered & used to log in, welcome bonus claimed",
            actual_result=actual,
            status="Pass",
            location="RegisterScreen -> LoginScreen -> Catalog -> RewardsScreen",
            screenshot_path=shot,
        )
    except Exception as exc:
        shot = capture_evidence(driver, tc_id)
        excel_reporter.record_test_case(
            scenario_id="TS-006",
            scenario_desc="Verify Student Registration, Login with New ID & Welcome Bonus Claim",
            tc_id=tc_id,
            tc_desc="Reject invalid registration input, register new ID, log in with new ID, and claim welcome bonus",
            steps=steps,
            preconditions="Backend (5099) and Frontend (5173) running",
            test_data=f"Invalid ID = {invalid_school_id}, New ID = {new_school_id}, Birth Date = 2005-01-15",
            post_conditions="Test failed",
            expected_result="Invalid input rejected, new ID registered & used to log in, welcome bonus claimed",
            actual_result=describe_error(exc),
            status="Fail",
            location="RegisterScreen -> LoginScreen -> Catalog -> RewardsScreen",
            screenshot_path=shot,
        )
        raise

# ---------------------------------------------------------------------------
# Additional negative test cases
# ---------------------------------------------------------------------------

def case_meta(tc_id, scenario_id, scenario_desc, tc_desc, steps, test_data, expected_result, location):
    return dict(
        tc_id=tc_id, scenario_id=scenario_id, scenario_desc=scenario_desc, tc_desc=tc_desc, steps=steps,
        preconditions="Backend (5099) and Frontend (5173) running", test_data=test_data,
        expected_result=expected_result, location=location,
    )


def pick_birth_date(driver, wait):
    scroll_and_click(driver, wait.until(EC.element_to_be_clickable((By.ID, "register-birthdate-btn"))))
    Select(wait_visible(driver, "//select[@aria-label='Year']", "year list")).select_by_value("2005")
    Select(wait_visible(driver, "//select[@aria-label='Month']", "month list")).select_by_value("0")
    scroll_and_click(driver, wait_visible(driver, "//button[normalize-space()='15']", "day 15"))


def register_student(driver, base_url, school_id):
    wait = go_to_register(driver, base_url)
    enter_school_id_on_keypad(driver, wait, "register-school-id-input", school_id)
    pick_birth_date(driver, wait)
    click_button_by_text(driver, wait, "Register", exact=True)
    click_dialog_button(driver, "Registration Complete", "OK")
    return wait


def open_wallet(driver):
    scroll_and_click(
        driver, wait_visible(driver, "//button[@title='Top up or withdraw wallet balance']", "wallet pill")
    )
    return wait_visible(driver, "//form//button[@type='submit']", "wallet form")


def assert_main_error(driver, expected=None) -> str:
    text = wait_visible(driver, "//main/p", "error message").text
    if expected:
        assert text == expected, f"Expected '{expected}', got '{text}'"
    return text


def test_tc009_login_rejects_unregistered_id(driver, base_url, excel_reporter):
    def body():
        wait = go_to_login(driver, base_url)
        enter_school_id_and_login(driver, wait, UNREGISTERED_SCHOOL_ID)
        text = assert_main_error(driver)
        assert text != "School ID must be exactly 7 digits.", f"7-digit ID was treated as invalid: '{text}'"
        assert not visible(driver, "//button[@aria-label='Show Cart']"), "Catalog opened"
        return f"Login with {UNREGISTERED_SCHOOL_ID} rejected with message '{text}'"

    run_case(driver, excel_reporter, body, **case_meta(
        "TC-009", "TS-001", "Verify Student Login & Keypad Validation",
        "Reject a 7-digit School ID that is not in the database",
        ["1. Open Login.", f"2. Enter '{UNREGISTERED_SCHOOL_ID}', press ENTER, click Login."],
        f"School ID = {UNREGISTERED_SCHOOL_ID} (not in database)",
        "Error message shown; stays on Login", "LoginScreen"))


def test_tc010_register_requires_birth_date(driver, base_url, excel_reporter):
    school_id = generate_fresh_school_id()

    def body():
        wait = go_to_register(driver, base_url)
        enter_school_id_on_keypad(driver, wait, "register-school-id-input", school_id)
        click_button_by_text(driver, wait, "Register", exact=True)
        return f"Rejected: '{assert_main_error(driver, 'Please select your birth date.')}'"

    run_case(driver, excel_reporter, body, **case_meta(
        "TC-010", "TS-006", "Verify Student Registration", "Reject registration without birth date",
        ["1. Open Register.", "2. Enter a valid ID, press ENTER.", "3. Click Register."],
        f"School ID = {school_id}, no birth date", "'Please select your birth date.'", "RegisterScreen"))


def test_tc011_register_rejects_existing_id(driver, base_url, excel_reporter):
    school_id = generate_fresh_school_id()

    def body():
        # Register the ID once, so it is certainly registered, then try the same ID again.
        register_student(driver, base_url, school_id)
        wait = go_to_register(driver, base_url)
        enter_school_id_on_keypad(driver, wait, "register-school-id-input", school_id)
        pick_birth_date(driver, wait)
        click_button_by_text(driver, wait, "Register", exact=True)
        name, element = wait_for_outcome(
            driver,
            {"accepted": dialog_title_xpath("Registration Complete"), "rejected": "//main/p"},
        )
        assert name == "rejected", f"Already registered ID {school_id} was accepted again"
        text = element.text
        assert text not in ("School ID must be exactly 7 digits.", "Please select your birth date."), (
            f"Rejected for the wrong reason: '{text}'"
        )
        return f"Second registration of {school_id} rejected with message '{text}'"

    run_case(driver, excel_reporter, body, **case_meta(
        "TC-011", "TS-006", "Verify Student Registration", "Reject an already registered School ID",
        ["1. Register a new School ID and click OK.", "2. Open Register again.",
         "3. Enter the same ID and a birth date, click Register."],
        f"School ID = {school_id} (registered in step 1)",
        "Error message shown; stays on Register", "RegisterScreen"))


def test_tc012_topup_rejects_zero_amount(driver, base_url, excel_reporter):
    def body():
        login_to_catalog(driver, base_url)
        scroll_and_click(driver, open_wallet(driver))
        click_dialog_button(driver, "Invalid Amount", "OK")
        return "'Invalid Amount' dialog shown and closed with OK"

    run_case(driver, excel_reporter, body, **case_meta(
        "TC-012", "TS-004", "Verify Wallet Top-Up / Withdraw", "Reject a zero top-up",
        ["1. Log in and open Wallet.", "2. Click Confirm Top Up without an amount.", "3. Click OK."],
        "Amount = 0", "'Invalid Amount' dialog", "Wallet"))


def test_tc013_withdraw_rejects_amount_above_balance(driver, base_url, excel_reporter):
    def body():
        wait = login_to_catalog(driver, base_url)
        balance = read_wallet_balance(driver)
        clicks = int(balance // 1000) + 1
        assert clicks <= 100, f"Balance {balance:.2f} is too large; use a smaller test account"
        open_wallet(driver)
        click_button_by_text(driver, wait, "Withdraw", exact=True)
        for _ in range(clicks):
            click_button_by_text(driver, wait, "+1000", exact=True)
        submit = wait_visible(driver, "//form//button[@type='submit']", "'Confirm Withdraw'")
        scroll_and_click(driver, submit)
        click_dialog_button(driver, "Insufficient Balance", "OK")
        return f"Withdrawal of {clicks * 1000} rejected with balance {balance:.2f}"

    run_case(driver, excel_reporter, body, **case_meta(
        "TC-013", "TS-004", "Verify Wallet Top-Up / Withdraw", "Reject withdrawal above balance",
        ["1. Log in and open Wallet > Withdraw.", "2. Select more than the balance.", "3. Confirm, then OK."],
        f"School ID = {VALID_SCHOOL_ID}", "'Insufficient Balance' dialog", "Wallet"))


def test_tc014_checkout_blocked_when_wallet_too_low(driver, base_url, excel_reporter):
    school_id = generate_fresh_school_id()

    def body():
        wait = register_student(driver, base_url, school_id)
        enter_school_id_and_login(driver, wait, school_id)
        wait_for_catalog(driver)
        balance = read_wallet_balance(driver)
        add_first_in_stock_item_to_cart(driver, wait)
        click_button_by_text(driver, wait, "Checkout", exact=True)
        message = wait_visible(
            driver, "//div[normalize-space()='Insufficient wallet balance for this order.']",
            f"insufficient balance message (new account balance was {balance:.2f})",
        ).text
        assert not visible(driver, dialog_title_xpath("Confirm Checkout")), "Checkout was offered"
        return f"Blocked with '{message}' (balance {balance:.2f})"

    run_case(driver, excel_reporter, body, **case_meta(
        "TC-014", "TS-002", "Verify Cart Checkout", "Block wallet checkout with too little balance",
        ["1. Register and log in as a new student.", "2. Add an item.", "3. Click Checkout with Wallet."],
        f"New School ID = {school_id}", "'Insufficient wallet balance for this order.'", "CartView"))


def test_tc015_cancel_checkout_empties_cart(driver, base_url, excel_reporter):
    def body():
        wait = login_to_catalog(driver, base_url)
        add_first_in_stock_item_to_cart(driver, wait, max_price=read_wallet_balance(driver))
        click_button_by_text(driver, wait, "Checkout", exact=True)
        click_dialog_button(driver, "Confirm Checkout", "Cancel")
        empty_xpath = "//p[normalize-space()='Your cart is empty.']"
        wait_visible(driver, empty_xpath, "empty cart message after Cancel")

        # Extra observation, written to the report but not part of Pass/Fail.
        close_floating_modal(driver)
        scroll_and_click(driver, wait_visible(driver, "//button[@aria-label='Show Cart']", "cart button"))
        wait_visible(driver, "//h2[normalize-space()='MY CART']", "MY CART")
        time.sleep(0.5)
        reopened = "still empty" if visible(driver, empty_xpath) else "NOT empty (items came back)"
        return f"MY CART empty after Cancel. Note: after closing and reopening, cart is {reopened}"

    run_case(driver, excel_reporter, body, **case_meta(
        "TC-015", "TS-002", "Verify Cart Checkout", "Cancelling checkout empties the cart",
        ["1. Add an item.", "2. Click Checkout.", "3. Click Cancel on 'Confirm Checkout'."],
        f"School ID = {VALID_SCHOOL_ID}", "MY CART shows 'Your cart is empty.'", "CartView"))


def test_tc016_keep_order_keeps_cart(driver, base_url, excel_reporter):
    def body():
        wait = login_and_add_item_to_cart(driver, base_url)
        click_button_by_text(driver, wait, "Cancel Order", exact=True)
        click_dialog_button(driver, "Cancel Order?", "Keep Order")
        wait_visible(driver, "//button[normalize-space()='Remove']", "cart item")
        return "Items stayed in MY CART after 'Keep Order'"

    run_case(driver, excel_reporter, body, **case_meta(
        "TC-016", "TS-005", "Verify Order Cancellation Flow", "'Keep Order' keeps the cart",
        ["1. Add an item.", "2. Click Cancel Order.", "3. Click Keep Order."],
        f"School ID = {VALID_SCHOOL_ID}", "Items remain in MY CART", "CartView"))
