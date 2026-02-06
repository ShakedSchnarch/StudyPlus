import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import { TrendingUp, ClipboardList, History, Star, Flame } from "lucide-react";
import StatCard from "./StatCard";

const DashboardView = ({ metrics }) => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="ציון ממוצע"
          value={`${metrics.avgScore}%`}
          color="indigo"
          icon={<TrendingUp />}
        />
        <StatCard
          title="מבחנים מתועדים"
          value={metrics.totalTests}
          color="amber"
          icon={<ClipboardList />}
        />
        <StatCard
          title={'סה"כ שאלות'}
          value={metrics.totalQuestions}
          color="emerald"
          icon={<History />}
        />
        <StatCard
          title="חשובות / קשות"
          value={`${metrics.importantCount} / ${metrics.difficultCount}`}
          color="rose"
          icon={<Star />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white soft-card p-6 rounded-3xl border border-slate-200">
          <h3 className="text-sm font-bold text-slate-500 mb-6 flex items-center gap-2 uppercase tracking-wider">
            <TrendingUp className="w-4 h-4 text-indigo-500" />
            מגמת ציונים לפי מבחן
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metrics.examTrend}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9"
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  dy={10}
                />
                <YAxis
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <Tooltip formatter={(val) => [`${val}%`, "ציון"]} />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#6366f1"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white soft-card p-6 rounded-3xl border border-slate-200">
          <h3 className="text-sm font-bold text-slate-500 mb-6 flex items-center gap-2 uppercase tracking-wider">
            <Flame className="w-4 h-4 text-rose-500" />
            חשיבות / קושי
          </h3>
          <div className="h-72 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: "חשובות", value: metrics.importantCount },
                    { name: "קשות", value: metrics.difficultCount },
                  ]}
                  dataKey="value"
                  innerRadius={50}
                  outerRadius={80}
                >
                  <Cell fill="#f59e0b" />
                  <Cell fill="#ef4444" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="text-xs text-slate-500 text-center">
            כל השאלות שסומנו כחשובות/קשות במבחנים שהוזנו
          </div>
        </div>
      </div>

      <div className="bg-white soft-card p-6 rounded-3xl border border-slate-200">
        <h3 className="text-sm font-bold text-slate-500 mb-6 flex items-center gap-2 uppercase tracking-wider">
          ניתוח לפי נושא
        </h3>
        <div className="h-64" style={{ direction: "ltr" }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={metrics.topicData}
              layout="vertical"
              margin={{ left: 16, right: 16, top: 8, bottom: 8 }}
              barCategoryGap={14}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="#f1f5f9"
              />
              <XAxis type="number" domain={[0, 100]} hide />
              <YAxis
                dataKey="name"
                type="category"
                width={220}
                tick={{
                  fontSize: 11,
                  fontWeight: 700,
                  fill: "#0f172a",
                  dx: -4,
                }}
              />
              <Tooltip
                cursor={{ fill: "#f8fafc" }}
                formatter={(value) => [`${value}%`, "ציון"]}
              />
              <Bar dataKey="score" radius={[0, 8, 8, 0]} barSize={20}>
                {metrics.topicData.map((entry, index) => (
                  <Cell
                    key={index}
                    fill={
                      entry.score > 80
                        ? "#10B981"
                        : entry.score > 60
                          ? "#F59E0B"
                          : "#EF4444"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;
