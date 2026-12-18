"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export interface ReceiptPdfPayload {
  receiptNumber: string;
  studentName: string;
  studentCode: string;
  className: string;
  paymentDate: string;
  paymentMethod: string;
  referenceNumber?: string | null;
  amountPaid: number | string;
  balanceAfter: number | string;
  remarks?: string | null;
}

export function downloadFeeReceiptPdf(data: ReceiptPdfPayload) {
  const doc = new jsPDF();

  // Header Banner (Deep Navy)
  doc.setFillColor(10, 30, 70);
  doc.rect(0, 0, 210, 42, "F");
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 42, 210, 3, "F");

  doc.setTextColor(250, 204, 21);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("EXCELLENCE ACADEMY", 18, 18);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(10);
  doc.text("The Path to Success  |  Director: Istekhar Ahmad", 18, 25);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(
    "Tekri, Near Faizan-e-Syed Masjid, Baneli Gaon, Titwala East - 421102, Maharashtra  |  Mob: 9987375086",
    18,
    33
  );

  // Receipt Title
  doc.setTextColor(10, 30, 70);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("OFFICIAL FEE PAYMENT RECEIPT", 18, 58);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Receipt No: ${data.receiptNumber}`, 130, 54);
  doc.text(`Date: ${data.paymentDate}`, 130, 60);

  autoTable(doc, {
    startY: 68,
    theme: "grid",
    headStyles: { fillColor: [10, 30, 70], textColor: [255, 255, 255] },
    styles: { fontSize: 10, cellPadding: 4 },
    head: [["Particulars", "Details"]],
    body: [
      ["Student Name", data.studentName],
      ["Student ID", data.studentCode],
      ["Class / Standard", data.className || "Maharashtra State Board"],
      ["Payment Method", data.paymentMethod.toUpperCase().replace("_", " ")],
      ["Reference / Txn No", data.referenceNumber || "Office Counter"],
      ["Amount Paid", `INR ${Number(data.amountPaid).toLocaleString("en-IN")}`],
      ["Remaining Fee Balance", `INR ${Number(data.balanceAfter).toLocaleString("en-IN")}`],
      ["Remarks", data.remarks || "Tuition fee installment received with thanks"],
    ],
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 170;

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "This is a computer-generated receipt from Excellence Academy Management Portal.",
    18,
    finalY + 18
  );
  doc.setTextColor(10, 30, 70);
  doc.setFont("helvetica", "bold");
  doc.text("Authorized Signatory", 150, finalY + 30);
  doc.setFont("helvetica", "normal");
  doc.text("Istekhar Ahmad (Director)", 142, finalY + 36);

  doc.save(`${data.receiptNumber}.pdf`);
}

export function downloadTableReportPdf(
  title: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const doc = new jsPDF({ orientation: headers.length > 6 ? "landscape" : "portrait" });

  doc.setFillColor(10, 30, 70);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 28, "F");
  doc.setTextColor(250, 204, 21);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(`EXCELLENCE ACADEMY - ${title.toUpperCase()}`, 14, 14);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8.5);
  doc.text(
    `Generated on ${new Date().toLocaleDateString("en-IN")}  |  Titwala East - 421102  |  Mob: 9987375086`,
    14,
    22
  );

  autoTable(doc, {
    startY: 34,
    head: [headers],
    body: rows.map((r) => r.map((c) => String(c ?? ""))),
    headStyles: { fillColor: [29, 78, 216], textColor: [255, 255, 255] },
    styles: { fontSize: 8.5, cellPadding: 3 },
  });

  doc.save(`excellence-${title.toLowerCase().replace(/\s+/g, "-")}.pdf`);
}
