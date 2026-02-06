import React from "react";
import { LayoutDashboard } from "lucide-react";

const PlannerView = ({ planData, handlePlanFile }) => {
  return (
    <div className="space-y-6">
      <div className="soft-card bg-white rounded-3xl border border-slate-200 p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-bold text-slate-500 flex items-center gap-2 uppercase tracking-wider">
            <LayoutDashboard className="w-4 h-4 text-indigo-500" /> תכנון תקופת
            מבחנים
          </h3>
          <input
            type="file"
            accept=".xlsx"
            onChange={(e) =>
              e.target.files?.[0] && handlePlanFile(e.target.files[0])
            }
          />
        </div>
        {planData.html ? (
          <div
            className="overflow-auto max-h-[650px] border border-slate-200 rounded-xl p-2 bg-white planner-table"
            dangerouslySetInnerHTML={{ __html: planData.html }}
          ></div>
        ) : (
          <div className="text-slate-400 text-sm">
            טען/י קובץ Excel כדי לראות את התכנון.
          </div>
        )}
        <div className="text-xs text-slate-400 mt-2">
          הנתונים נשמרים מקומית ב‑localStorage אחרי טעינה. צבעי תא ממוזג לא תמיד
          נשמרים ב‑HTML viewer.
        </div>
      </div>
    </div>
  );
};

export default PlannerView;
