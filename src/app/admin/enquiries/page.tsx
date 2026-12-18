"use client";

import React, { useEffect, useState } from "react";
import { Phone, Save, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";

interface EnquiryRow {
  id: string;
  studentName: string;
  parentName: string;
  phone: string;
  email: string | null;
  interestedClass: string;
  message: string | null;
  source: string;
  status: string;
  internalNotes: string | null;
  followUpDate: string | null;
  createdAt: string;
}

export default function AdminEnquiriesPage() {
  const { toast } = useToast();
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);

  const load = async () => {
    const res = await fetch("/api/admin/enquiries");
    const data = await res.json();
    setEnquiries(data.enquiries || []);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const updateEnquiry = async (item: EnquiryRow) => {
    const res = await fetch(`/api/admin/enquiries/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: item.status,
        internalNotes: item.internalNotes,
        followUpDate: item.followUpDate || "",
      }),
    });
    if (res.ok) {
      toast({ title: "Enquiry Updated" });
      load();
    }
  };

  const remove = async (id: string) => {
    await fetch(`/api/admin/enquiries/${id}`, { method: "DELETE" });
    toast({ title: "Enquiry Removed" });
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-[#0A1E46]">Admission Enquiries Desk</h2>
        <p className="text-xs text-slate-500">
          Track website leads, parent callbacks, follow-up dates &amp; admission conversions.
        </p>
      </div>

      <div className="space-y-4">
        {enquiries.map((e) => (
          <div
            key={e.id}
            className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm grid gap-4 lg:grid-cols-12 items-start"
          >
            <div className="lg:col-span-5 space-y-1.5 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold text-[#0A1E46]">{e.studentName}</span>
                <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold text-[#1D4ED8]">
                  {e.interestedClass}
                </span>
              </div>
              <p className="font-semibold text-slate-600">
                Parent: {e.parentName} •{" "}
                <a href={`tel:${e.phone}`} className="inline-flex items-center gap-1 text-[#1D4ED8] font-bold">
                  <Phone className="h-3 w-3" /> {e.phone}
                </a>
              </p>
              {e.message && <p className="text-slate-600 bg-slate-50 rounded-xl p-2.5">{e.message}</p>}
              <p className="text-[11px] text-slate-400">
                Submitted: {formatDate(e.createdAt)} • Source: {e.source}
              </p>
            </div>

            <div className="lg:col-span-7 grid gap-3 sm:grid-cols-3 text-xs">
              <div>
                <label className="font-bold text-slate-500 block mb-1">Status</label>
                <select
                  value={e.status}
                  onChange={(ev) =>
                    setEnquiries((prev) =>
                      prev.map((row) =>
                        row.id === e.id ? { ...row, status: ev.target.value } : row
                      )
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="interested">Interested</option>
                  <option value="admission_completed">Admission Completed</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-500 block mb-1">Follow-up Date</label>
                <input
                  type="date"
                  value={e.followUpDate || ""}
                  onChange={(ev) =>
                    setEnquiries((prev) =>
                      prev.map((row) =>
                        row.id === e.id ? { ...row, followUpDate: ev.target.value } : row
                      )
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={() => updateEnquiry(e)}
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-[#0A1E46] py-2 font-bold text-white"
                >
                  <Save className="h-3.5 w-3.5 text-[#FACC15]" /> Save
                </button>
                <button
                  type="button"
                  onClick={() => remove(e.id)}
                  className="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="sm:col-span-3">
                <input
                  placeholder="Internal counseling notes..."
                  value={e.internalNotes || ""}
                  onChange={(ev) =>
                    setEnquiries((prev) =>
                      prev.map((row) =>
                        row.id === e.id ? { ...row, internalNotes: ev.target.value } : row
                      )
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
