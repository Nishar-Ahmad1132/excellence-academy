"use client";

import React, { useEffect, useState } from "react";
import { Download, Plus, Sliders } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { downloadFeeReceiptPdf } from "@/lib/pdf";
import { formatCurrency, formatDate } from "@/lib/utils";

interface FeeAccountRow {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  className: string;
  parentPhone: string;
  totalFee: string;
  discountAmount: string;
  scholarshipAmount: string;
  additionalCharges: string;
  netPayable: string;
  paidAmount: string;
  pendingAmount: string;
  status: string;
}

interface PaymentRow {
  id: string;
  studentName: string;
  studentCode: string;
  className: string;
  amount: string;
  paymentDate: string;
  paymentMethod: string;
  referenceNumber: string | null;
  receiptNumber: string | null;
  balanceAfter: string | null;
  remarks: string | null;
}

export default function AdminFeesPage() {
  const { toast } = useToast();
  const [summary, setSummary] = useState({
    totalCollected: 0,
    totalPending: 0,
    totalAccounts: 0,
    overdueCount: 0,
  });
  const [accounts, setAccounts] = useState<FeeAccountRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [payOpen, setPayOpen] = useState(false);
  const [adjusting, setAdjusting] = useState<FeeAccountRow | null>(null);

  const [payForm, setPayForm] = useState({
    studentId: "",
    amount: "",
    paymentDate: new Date().toISOString().slice(0, 10),
    paymentMethod: "upi",
    referenceNumber: "",
    remarks: "Tuition fee installment",
  });

  const load = async () => {
    const res = await fetch("/api/admin/fees");
    const data = await res.json();
    setSummary(data.summary || summary);
    setAccounts(data.accounts || []);
    setPayments(data.payments || []);
    if (data.accounts?.[0] && !payForm.studentId) {
      setPayForm((f) => ({ ...f, studentId: data.accounts[0].studentId }));
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/fees/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payForm,
        amount: Number(payForm.amount),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Payment Error", description: data.error, type: "error" });
      return;
    }
    toast({
      title: "Payment Recorded!",
      description: `Receipt ${data.receipt.receiptNumber} generated.`,
    });
    setPayOpen(false);
    setPayForm((f) => ({ ...f, amount: "", referenceNumber: "" }));
    load();
  };

  const handleAdjustFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjusting) return;
    const res = await fetch("/api/admin/fees/adjust", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accountId: adjusting.id,
        totalFee: adjusting.totalFee,
        discountAmount: adjusting.discountAmount,
        scholarshipAmount: adjusting.scholarshipAmount,
        additionalCharges: adjusting.additionalCharges,
      }),
    });
    if (res.ok) {
      toast({ title: "Fee Account Updated" });
      setAdjusting(null);
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1E46]">Fee Management &amp; PDF Receipts</h2>
          <p className="text-xs text-slate-500">
            Track balances, apply scholarships/discounts, record payments &amp; download official receipts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPayOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E46] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4 text-[#FACC15]" /> Record Fee Payment
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="text-xs font-bold text-emerald-800">Total Collected</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-950">
            {formatCurrency(summary.totalCollected)}
          </div>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4">
          <div className="text-xs font-bold text-red-800">Pending Receivables</div>
          <div className="mt-1 text-2xl font-extrabold text-red-950">
            {formatCurrency(summary.totalPending)}
          </div>
        </div>
        <div className="rounded-2xl border border-blue-100 bg-white p-4">
          <div className="text-xs font-bold text-slate-500">Active Fee Accounts</div>
          <div className="mt-1 text-2xl font-extrabold text-[#0A1E46]">{summary.totalAccounts}</div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="text-xs font-bold text-amber-900">Overdue Accounts</div>
          <div className="mt-1 text-2xl font-extrabold text-amber-950">{summary.overdueCount}</div>
        </div>
      </div>

      {/* Student Fee Ledger */}
      <div className="overflow-x-auto rounded-2xl border border-blue-100 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-3.5 text-sm font-bold text-[#0A1E46]">
          Student Fee Accounts
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FBFF] border-b border-blue-100 text-[11px] font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Net Payable</th>
              <th className="px-4 py-3">Paid</th>
              <th className="px-4 py-3">Pending</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {accounts.map((acc) => (
              <tr key={acc.id} className="hover:bg-blue-50/30">
                <td className="px-4 py-3">
                  <div className="font-bold text-[#0A1E46]">{acc.studentName}</div>
                  <div className="text-[11px] text-slate-500">
                    {acc.studentCode} • {acc.className}
                  </div>
                </td>
                <td className="px-4 py-3 font-bold">{formatCurrency(acc.netPayable)}</td>
                <td className="px-4 py-3 font-bold text-emerald-700">{formatCurrency(acc.paidAmount)}</td>
                <td className="px-4 py-3 font-bold text-red-600">{formatCurrency(acc.pendingAmount)}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      acc.status === "paid"
                        ? "bg-emerald-100 text-emerald-800"
                        : acc.status === "overdue"
                        ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {acc.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-1.5">
                  <button
                    type="button"
                    onClick={() => setAdjusting(acc)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-50"
                  >
                    <Sliders className="h-3 w-3" /> Adjust
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPayForm((f) => ({
                        ...f,
                        studentId: acc.studentId,
                        amount: acc.pendingAmount,
                      }));
                      setPayOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    + Pay
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Payment History & PDF Receipts */}
      <div className="overflow-x-auto rounded-2xl border border-blue-100 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-3.5 text-sm font-bold text-[#0A1E46]">
          Payment History &amp; Official PDF Receipts
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FBFF] border-b border-blue-100 text-[11px] font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Receipt No</th>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Method / Ref</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3 text-right">PDF Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-bold text-[#1D4ED8]">{p.receiptNumber || "—"}</td>
                <td className="px-4 py-3 font-semibold text-[#0A1E46]">{p.studentName}</td>
                <td className="px-4 py-3">{formatDate(p.paymentDate)}</td>
                <td className="px-4 py-3 uppercase">
                  {p.paymentMethod.replace("_", " ")} {p.referenceNumber ? `• ${p.referenceNumber}` : ""}
                </td>
                <td className="px-4 py-3 font-bold text-emerald-700">{formatCurrency(p.amount)}</td>
                <td className="px-4 py-3 text-right">
                  {p.receiptNumber && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadFeeReceiptPdf({
                          receiptNumber: p.receiptNumber!,
                          studentName: p.studentName,
                          studentCode: p.studentCode,
                          className: p.className,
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
                      <Download className="h-3.5 w-3.5" /> Receipt PDF
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Record Payment Modal */}
      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Record Fee Payment">
        <form onSubmit={handleRecordPayment} className="space-y-3 text-xs">
          <div>
            <label className="font-bold block mb-1">Student *</label>
            <select
              value={payForm.studentId}
              onChange={(e) => setPayForm({ ...payForm, studentId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
            >
              {accounts.map((a) => (
                <option key={a.studentId} value={a.studentId}>
                  {a.studentName} ({a.studentCode}) — Pending: ₹{a.pendingAmount}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-bold block mb-1">Amount (INR) *</label>
              <input
                type="number"
                required
                min={1}
                value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Payment Date *</label>
              <input
                type="date"
                required
                value={payForm.paymentDate}
                onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Method *</label>
              <select
                value={payForm.paymentMethod}
                onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Reference / Transaction No</label>
              <input
                value={payForm.referenceNumber}
                onChange={(e) => setPayForm({ ...payForm, referenceNumber: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="font-bold block mb-1">Remarks</label>
            <input
              value={payForm.remarks}
              onChange={(e) => setPayForm({ ...payForm, remarks: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <button type="submit" className="w-full rounded-xl bg-[#0A1E46] py-2.5 font-bold text-white">
            Confirm Payment &amp; Issue Receipt
          </button>
        </form>
      </Modal>

      {/* Fee Adjustment Modal */}
      <Modal
        open={Boolean(adjusting)}
        onClose={() => setAdjusting(null)}
        title={`Adjust Fees — ${adjusting?.studentName || ""}`}
      >
        {adjusting && (
          <form onSubmit={handleAdjustFee} className="space-y-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="font-bold block mb-1">Total Base Fee (₹)</label>
                <input
                  type="number"
                  value={adjusting.totalFee}
                  onChange={(e) => setAdjusting({ ...adjusting, totalFee: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Discount (₹)</label>
                <input
                  type="number"
                  value={adjusting.discountAmount}
                  onChange={(e) => setAdjusting({ ...adjusting, discountAmount: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Scholarship (₹)</label>
                <input
                  type="number"
                  value={adjusting.scholarshipAmount}
                  onChange={(e) =>
                    setAdjusting({ ...adjusting, scholarshipAmount: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Additional Charges (₹)</label>
                <input
                  type="number"
                  value={adjusting.additionalCharges}
                  onChange={(e) =>
                    setAdjusting({ ...adjusting, additionalCharges: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <button type="submit" className="w-full rounded-xl bg-[#0A1E46] py-2.5 font-bold text-white">
              Recalculate &amp; Save
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
