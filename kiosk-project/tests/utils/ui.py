"""Browser helpers shared by the kiosk, admin and end-to-end tests."""
import os

from selenium.common.exceptions import (
    ElementClickInterceptedException,
    ElementNotInteractableException,
    StaleElementReferenceException,
)
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from utils.driver_factory import EVIDENCE_DIR


def capture_evidence(driver, tc_id: str) -> str:
    path = os.path.join(EVIDENCE_DIR, f"{tc_id}.png")
    driver.save_screenshot(path)
    return path


def scroll_and_click(driver, element, timeout: int = 5):
    """Real click only. Retries while an animation or overlay is in the way.

    No JavaScript fallback: it would click through dialogs and hide failures.
    """
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", element)

    def _try_click(_):
        element.click()
        return True

    WebDriverWait(
        driver,
        timeout,
        ignored_exceptions=(ElementClickInterceptedException, ElementNotInteractableException),
    ).until(_try_click, "Element stayed covered or not interactable")


def describe_error(exc) -> str:
    """Readable one-line text for the 'actual result' column of the report."""
    message = getattr(exc, "msg", None) or str(exc)
    first_line = message.strip().splitlines()[0] if message.strip() else "no details"
    return f"{type(exc).__name__}: {first_line}"


def visible(driver, xpath: str):
    found = []
    for element in driver.find_elements(By.XPATH, xpath):
        try:
            if element.is_displayed():
                found.append(element)
        except StaleElementReferenceException:
            pass
    return found


def wait_visible(driver, xpath: str, description: str, timeout: int = 10):
    return WebDriverWait(driver, timeout).until(
        lambda d: next(iter(visible(d, xpath)), False),
        f"Timed out waiting for {description}",
    )


def wait_for_outcome(driver, outcomes: dict, timeout: int = 12):
    """Wait until any one of the named XPaths is visible; return (name, element)."""

    def _first(d):
        for name, xpath in outcomes.items():
            matches = visible(d, xpath)
            if matches:
                return name, matches[0]
        return False

    return WebDriverWait(driver, timeout).until(
        _first, f"Timed out waiting for one of: {', '.join(outcomes)}"
    )


def dialog_title_xpath(title: str) -> str:
    return f"//*[self::h3 or self::h4][normalize-space()='{title}']"


def click_dialog_button(driver, title: str, button_text: str, timeout: int = 10):
    """Click a button inside the dialog with this title.

    Several dialogs reuse the label of a button behind them ('Redeem',
    'Confirm Top Up'), so the search must be limited to the dialog.
    """
    xpath = f"{dialog_title_xpath(title)}/parent::div//button[normalize-space()='{button_text}']"
    button = wait_visible(driver, xpath, f"'{button_text}' in dialog '{title}'", timeout)
    scroll_and_click(driver, button)
    WebDriverWait(driver, timeout).until(
        EC.staleness_of(button), f"Dialog '{title}' did not close"
    )


def run_case(driver, excel_reporter, body, **meta):
    """Run one case and record Pass or Fail from what really happened."""
    try:
        actual = body()
    except Exception as exc:
        excel_reporter.record_test_case(
            **meta, post_conditions="Test failed", actual_result=describe_error(exc), status="Fail",
            screenshot_path=capture_evidence(driver, meta["tc_id"]),
        )
        raise
    excel_reporter.record_test_case(
        **meta, post_conditions="Expected result verified", actual_result=actual, status="Pass",
        screenshot_path=capture_evidence(driver, meta["tc_id"]),
    )
