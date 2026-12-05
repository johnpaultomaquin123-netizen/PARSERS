import os
from datetime import datetime
from copy import copy
import openpyxl
from openpyxl.drawing.image import Image as XLImage
from PIL import Image as PILImage


HEADERS_SUMMARY = [
    "Test Scenario ID",
    "Test Scenario Description",
    "Test Case ID",
    "Test Case Description",
    "Actual Result",
    "Status (pass/fail/blocked)",
    "Executed by",
    "Location",
    "Executed Date",
    "Comments ( if any )",
]


class KioskExcelReporter:
    def __init__(self, output_path: str, module_url: str = "http://localhost:5173/"):
        self.output_path = output_path
        self.module_url = module_url
        os.makedirs(os.path.dirname(output_path), exist_ok=True)

        self.wb = openpyxl.Workbook()
        self.summary_ws = self.wb.active
        self.summary_ws.title = "Test Execution Result"
        self._init_summary_sheet()

        self.template_ws = self.wb.create_sheet(title="TC-Template")
        self._init_template_sheet()

    def _init_summary_sheet(self):
        ws = self.summary_ws
        ws["A1"] = "Project Name:"
        ws["B1"] = "PARSERS Student Merchandise Kiosk"
        ws["A2"] = "Module Name:"
        ws["B2"] = self.module_url
        ws["A3"] = "Created By:"
        ws["B3"] = "PARSERS QA Automation"

        header_row = 5
        for col_idx, text in enumerate(HEADERS_SUMMARY, start=1):
            cell = ws.cell(row=header_row, column=col_idx, value=text)
            cell.font = openpyxl.styles.Font(bold=True)

    def _init_template_sheet(self):
        ws = self.template_ws
        ws["A1"] = "Project Name:"
        ws["B1"] = "PARSERS Student Merchandise Kiosk"
        ws["A2"] = "Module Name:"
        ws["B2"] = ""
        ws["A3"] = "Test Case Id:"
        ws["B3"] = ""
        ws["A4"] = "Test Case Description:"
        ws["B4"] = ""
        ws["A5"] = "Test Result:"
        ws["B5"] = ""

        tc_headers = [
            "Test Steps",
            "Pre-conditions",
            "Test Data",
            "Post Conditions",
            "Expected Result",
            "Actual Result",
            "Attached Evidence of Actual Result",
        ]
        for col_idx, text in enumerate(tc_headers, start=1):
            cell = ws.cell(row=8, column=col_idx, value=text)
            cell.font = openpyxl.styles.Font(bold=True)

    def _clone_template(self, sheet_title: str):
        if sheet_title in self.wb.sheetnames:
            del self.wb[sheet_title]
        target = self.wb.copy_worksheet(self.template_ws)
        target.title = sheet_title
        for r in range(1, target.max_row + 1):
            for c in range(1, target.max_column + 1):
                src_cell = self.template_ws.cell(row=r, column=c)
                dst_cell = target.cell(row=r, column=c)
                if src_cell.has_style:
                    dst_cell.font = copy(src_cell.font)
                    dst_cell.fill = copy(src_cell.fill)
                    dst_cell.border = copy(src_cell.border)
                    dst_cell.alignment = copy(src_cell.alignment)
        return target

    def record_test_case(
        self,
        scenario_id: str,
        scenario_desc: str,
        tc_id: str,
        tc_desc: str,
        steps: list[str],
        preconditions: str,
        test_data: str,
        post_conditions: str,
        expected_result: str,
        actual_result: str,
        status: str,
        location: str,
        screenshot_path: str | None = None,
        comments: str = "",
    ):
        exec_date = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        next_row = self.summary_ws.max_row + 1
        row_values = [
            scenario_id,
            scenario_desc,
            tc_id,
            tc_desc,
            actual_result,
            status,
            "Automation (Selenium)",
            location,
            exec_date,
            comments,
        ]
        for col_idx, val in enumerate(row_values, start=1):
            self.summary_ws.cell(row=next_row, column=col_idx, value=val)

        tc_ws = self._clone_template(tc_id)
        tc_ws["B2"] = scenario_desc
        tc_ws["B3"] = tc_id
        tc_ws["B4"] = tc_desc
        tc_ws["B5"] = status

        for idx, step_text in enumerate(steps, start=9):
            tc_ws.cell(row=idx, column=1, value=step_text)
            if idx == 9:
                tc_ws.cell(row=idx, column=2, value=preconditions)
                tc_ws.cell(row=idx, column=3, value=test_data)
                tc_ws.cell(row=idx, column=4, value=post_conditions)
                tc_ws.cell(row=idx, column=5, value=expected_result)
                tc_ws.cell(row=idx, column=6, value=actual_result)

        if screenshot_path and os.path.exists(screenshot_path):
            thumb_path = screenshot_path
            try:
                with PILImage.open(screenshot_path) as im:
                    im.thumbnail((420, 560))
                    thumb_path = screenshot_path.replace(".png", "_thumb.png")
                    im.save(thumb_path)
            except Exception:
                thumb_path = screenshot_path

            img = XLImage(thumb_path)
            tc_ws.add_image(img, "G9")
            tc_ws.row_dimensions[9].height = 240
            tc_ws.column_dimensions["G"].width = 58

        self.save()

    def save(self):
        self.wb.save(self.output_path)
