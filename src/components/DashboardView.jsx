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
} from "recharts";
import {
  TrendingUp,
  ClipboardList,
  History,
  Target,
  Gauge,
} from "lucide-react";
import StatCard from "./StatCard";

const bucketColor = (range) => {
  if (range === "0-59") return "#ef4444";
  if (range === "60-69") return "#f97316";
  if (range === "70-79") return "#f59e0b";
  if (range === "80-89") return "#22c55e";
  return "#16a34a";
};

const topicColor = (score) => {
  if (score >= 85) return "#16a34a";
  if (score >= 70) return "#f59e0b";
  return "#ef4444";
};

const deltaLabel = (delta) => {
  if (delta == null) return "—";
  return `${delta > 0 ? "+" : ""}${delta}%`;
};

const DashboardView = ({ metrics }) => {
  const topicChartData = [...metrics.topicData]
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard
          title="ציון ממוצע"
          value={`${metrics.avgScore}%`}
          color="indigo"
          icon={<TrendingUp />}
        />
        <StatCard
          title="שיפור ממבחן קודם"
          value={deltaLabel(metrics.scoreDelta)}
          color={metrics.scoreDelta != null && metrics.scoreDelta < 0 ? "rose" : "sky"}
          icon={<Gauge />}
        />
        <StatCard
          title="שיעור מעבר"
          value={`${metrics.passRate}%`}
          color="emerald"
          icon={<Target />}
        />
        <StatCard
          title="כיסוי נושאים"
          value={`${metrics.topicCoverage}%`}
          color="amber"
          icon={<ClipboardList />}
        />
        <StatCard
          title={'סה"כ שאלות מדווחות'}
          value={metrics.totalQuestions}
          color="cyan"
          icon={<History />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white soft-card p-6 rounded-3xl border border-slate-200">
          <h3 className="text-sm font-bold text-slate-500 mb-6 flex items-center gap-2 uppercase tracking-wider">
            <TrendingUp className="w-4 h-4 text-indigo-500" />
            מגמת ציונים לפי מבחנים
          </h3>
          <div className="h-72">
            {metrics.examTrend.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                עדיין אין מספיק מבחנים להצגת מגמה.
              </div>
            ) : (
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
                  <Tooltip formatter={(val) => [`${val}%`, "ציון מבחן"]} />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#6366f1"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white soft-card p-6 rounded-3xl border border-slate-200">
          <h3 className="text-sm font-bold text-slate-500 mb-6 flex items-center gap-2 uppercase tracking-wider">
            <Target className="w-4 h-4 text-emerald-500" />
            פיזור ציוני סעיפים
          </h3>
          <div className="h-72" style={{ direction: "ltr" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.scoreBuckets}
                margin={{ top: 4, right: 10, left: 6, bottom: 8 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9"
                />
                <XAxis dataKey="range" axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => [value, "מספר סעיפים"]} />
                <Bar dataKey="count" radius={[10, 10, 0, 0]}>
                  {metrics.scoreBuckets.map((bucket) => (
                    <Cell key={bucket.range} fill={bucketColor(bucket.range)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white soft-card p-6 rounded-3xl border border-slate-200">
          <h3 className="text-sm font-bold text-slate-500 mb-6 uppercase tracking-wider">
            ניתוח עומק לפי נושא (ציון מול כמות תרגול)
          </h3>
          <div className="h-[360px]" style={{ direction: "ltr" }}>
            {topicChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                אין נתונים להצגת ניתוח נושאים.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topicChartData}
                  layout="vertical"
                  margin={{ top: 8, right: 18, left: 8, bottom: 8 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis type="number" domain={[0, 100]} />
                  <YAxis
                    dataKey="shortName"
                    type="category"
                    width={140}
                    tick={{ fontSize: 11, fill: "#0f172a" }}
                  />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    formatter={(value, key) =>
                      key === "score"
                        ? [`${value}%`, "ציון ממוצע"]
                        : [value, "מספר סעיפים"]
                    }
                    labelFormatter={(label, payload) =>
                      payload?.[0]?.payload?.name || label
                    }
                  />
                  <Bar dataKey="score" radius={[0, 8, 8, 0]} barSize={18}>
                    {topicChartData.map((topic) => (
                      <Cell key={topic.id} fill={topicColor(topic.score)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white soft-card p-6 rounded-3xl border border-slate-200 space-y-4">
          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
            פוקוס ללמידה הבאה
          </h3>
          <div className="space-y-2">
            <div className="text-xs text-slate-400 uppercase tracking-wider">
              הנושא החזק ביותר
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-800 text-sm font-bold">
              {metrics.strongestTopic
                ? `${metrics.strongestTopic.shortName} (${metrics.strongestTopic.score}%)`
                : "עדיין אין נתונים"}
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-xs text-slate-400 uppercase tracking-wider">
              הנושא שדורש חיזוק
            </div>
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-800 text-sm font-bold">
              {metrics.weakestTopic
                ? `${metrics.weakestTopic.shortName} (${metrics.weakestTopic.score}%)`
                : "עדיין אין נתונים"}
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-xs text-slate-400 uppercase tracking-wider">
              תתי נושאים חלשים שחוזרים במבחנים
            </div>
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {metrics.weakSubTopics.length === 0 && (
                <div className="text-sm text-slate-400">
                  אין עדיין מספיק נתונים לזיהוי.
                </div>
              )}
              {metrics.weakSubTopics.map((item) => (
                <div
                  key={`${item.topicName}_${item.subTopic}`}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <div className="text-xs text-slate-500">
                    {item.topicName} • {item.count} מופעים
                  </div>
                  <div className="text-sm font-bold text-slate-800">
                    {item.subTopic}
                  </div>
                  <div className="text-xs text-rose-600 font-bold">
                    ממוצע {item.score}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;
