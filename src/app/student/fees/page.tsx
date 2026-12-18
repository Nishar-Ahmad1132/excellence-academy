"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { downloadFeeReceiptPdf } from "@/lib/pdf";
import { formatCurrency, formatDate } from "@/lib/utils";

interface StudentFeePayload {
  student: { fullName: string; studentCode: string; className: string };
  fees: {
    account: {
      totalFee: string;
      discountAmount: string;
      netPayable: string;
      paidAmount: string;
      pendingAmount: string;
      nextDueDate: string | null;
      status: string;
    } | null;
    payments: {
      id: string;
      amount: string;
      paymentDate: string;
      paymentMethod: string;
      referenceNumber: string | null;
      receiptNumber: string | null;
      balanceAfter: string | null;
      remarks: string | null;
    }[];
  };
}

export default function StudentFeesPage() {
  const [data, setData] = useState<StudentFeePayload | null>(null);

  useEffect(() => {
    fetch("/api/student/portal")
      .then((r) => r.json())
      .then((d) => setData(d));
  }, []);

  if (!data) return null;
  const acc = data.fees.account;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-[#0A1E46]">My Fee Dashboard &amp; Receipts</h2>
        <p className="text-xs text-slate-500">
          View fee breakdown, due dates, payment history &amp; download official PDF receipts.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-blue-100 bg-white p-4">
          <div className="text-xs font-bold text-slate-500">Total Payable</div>
          <div className="mt-1 text-2xl font-extrabold text-[#0A1E46]">
            {formatCurrency(acc?.netPayable || 0)}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="text-xs font-bold text-emerald-800">Paid Fees</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-950">
            {formatCurrency(acc?.paidAmount || 0)}
          </div>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4">
          <div className="text-xs font-bold text-red-800">Pending Fees</div>
          <div className="mt-1 text-2xl font-extrabold text-red-950">
            {formatCurrency(acc?.pendingAmount || 0)}
          </div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="text-xs font-bold text-amber-900">Next Due Date</div>
          <div className="mt-1 text-lg font-extrabold text-amber-950">
            {acc?.nextDueDate ? formatDate(acc.nextDueDate) : "Cleared"}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-blue-100 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FBFF] border-b border-blue-100 text-[11px] font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Receipt No</th>
              <th className="px-4 py-3">Payment Date</th>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3">Amount Paid</th>
              <th className="px-4 py-3 text-right">Receipt PDF</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.fees.payments.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-bold text-[#1D4ED8]">{p.receiptNumber || "—"}</td>
                <td className="px-4 py-3">{formatDate(p.paymentDate)}</td>
                <td className="px-4 py-3 uppercase">{p.paymentMethod.replace("_", " ")}</td>
                <td className="px-4 py-3 font-bold text-emerald-700">{formatCurrency(p.amount)}</td>
                <td className="px-4 py-3 text-right">
                  {p.receiptNumber && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadFeeReceiptPdf({
                          receiptNumber: p.receiptNumber!,
                          studentName: data.student.fullName,
                          studentCode: data.student.studentCode,
                          className: data.student.className,
                          paymentDate: p.paymentDate,
                          paymentMethod: p.paymentMethod,
                          referenceNumber: p.referenceNumber,
                          amountPaid: p.amount,
                          balanceAfter: p.balanceAfter || "0",
                          remarks: p.remarks,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0A1E46] px-3 py-1.5 text-[11px] font-bold text-[#FACC15]"
                    >
                      <Download className="h-3.5 w-3.5" /> Download Receipt
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
