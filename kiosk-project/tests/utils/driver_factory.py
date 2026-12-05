import os
from selenium import webdriver
from selenium.webdriver.edge.options import Options as EdgeOptions
from selenium.webdriver.edge.service import Service as EdgeService

TESTS_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CANDIDATE_DRIVERS = [
    os.path.join(TESTS_DIR, "msedgedriver.exe"),
    os.path.join(TESTS_DIR, "utils", "msedgedriver.exe"),
]
REPORT_DIR = os.path.join(TESTS_DIR, "report")
EVIDENCE_DIR = os.path.join(REPORT_DIR, "evidence")
os.makedirs(EVIDENCE_DIR, exist_ok=True)


def create_driver(headless: bool = False):
    options = EdgeOptions()
    options.add_argument("--window-size=784,1064")
    options.add_argument("--disable-gpu")
    if headless:
        options.add_argument("--headless=new")

    driver_path = next((p for p in CANDIDATE_DRIVERS if os.path.isfile(p)), None)
    service = EdgeService(executable_path=driver_path) if driver_path else EdgeService()
    driver = webdriver.Edge(service=service, options=options)
    driver.implicitly_wait(3)
    return driver