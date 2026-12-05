import os
import pytest
from utils.driver_factory import REPORT_DIR, create_driver
from utils.excel_reporter import KioskExcelReporter


@pytest.fixture(scope="session")
def excel_reporter():
    report_file = os.path.join(REPORT_DIR, "test-execution-report.xlsx")
    reporter = KioskExcelReporter(output_path=report_file)
    yield reporter
    reporter.save()


@pytest.fixture
def driver():
    drv = create_driver(headless=False)
    yield drv
    drv.quit()


@pytest.fixture
def base_url():
    return "http://localhost:5173"