import React, { useMemo } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
    PieChart, Pie, Cell, Legend, Line, ComposedChart
} from 'recharts';

interface StudentData {
    [key: string]: any;
}

interface ReportProps {
    data: StudentData[];
    passPercentage: number;
}

const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * Math.PI / 180);
    const y = cy + radius * Math.sin(-midAngle * Math.PI / 180);

    if (percent < 0.05) return null;

    return (
        <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={9} fontWeight="bold">
            {`${(percent * 100).toFixed(0)}%`}
        </text>
    );
};

export default function Report({ data }: ReportProps) {
    const { subjects, students, comboData, stackSubjects } = useMemo(() => {
        if (!data.length) return { subjects: [], students: [], comboData: [], stackSubjects: [] };

        const rawSubjects = Object.keys(data[0]).filter(k =>
            !['Register Number', 'Student Name', 'Total', 'Percentage', 'Rank', 'Status'].includes(k) &&
            typeof data[0][k] === 'number'
        );

        let studentsMapped = data.map(s => {
            let total = 0;
            let highest = -1;
            let lowest = 999;
            rawSubjects.forEach(sub => {
                const val = Number(s[sub]) || 0;
                total += val;
                if (val > highest) highest = val;
                if (val < lowest) lowest = val;
            });
            return {
                ...s,
                name: s['Student Name'] || s['Register Number'],
                shortName: (s['Student Name'] || s['Register Number']).split(' ')[0],
                total,
                highest,
                lowest,
                avg: rawSubjects.length ? total / rawSubjects.length : 0
            };
        }).sort((a, b) => b.total - a.total).slice(0, 7);

        const top2 = studentsMapped.slice(0, 2);
        const combo = rawSubjects.map(sub => ({
            subject: sub,
            student1: top2[0] ? top2[0][sub] : 0,
            student2: top2[1] ? top2[1][sub] : 0,
            student1Name: top2[0] ? top2[0].name : 'Student 1',
            student2Name: top2[1] ? top2[1].name : 'Student 2'
        }));

        const stackSubjects = rawSubjects.slice(0, 4);
        return { subjects: rawSubjects, students: studentsMapped, comboData: combo, stackSubjects };
    }, [data]);

    if (!students.length) return null;

    const CHART_COLORS = ['#629DD1', '#8FC2DF', '#BDD5E1', '#A3A6A9', '#4E5779', '#469C9E', '#A4C3D2'];

    return (
        <div id="pdf-report-container" className="bg-[#F0F2F5] p-6 max-w-[800px] font-sans text-[#4A5568] mx-auto" style={{ width: '800px', margin: '0 auto', boxSizing: 'border-box' }}>
            <div className="bg-[#323A5B] text-center py-4 rounded-t-lg">
                <h1 className="text-white text-[22px] font-normal tracking-wide m-0">Student Achievement Data Report</h1>
            </div>

            <div className="bg-white p-6 shadow-sm rounded-b-lg border border-gray-200">
                <div className="mb-8 overflow-hidden border border-[#D1D5DB]">
                    <table className="w-full text-center text-[11px] border-collapse bg-white">
                        <thead className="bg-[#E9EDF4] text-[#4A5568] font-semibold">
                            <tr>
                                <th className="py-2.5 px-2 border border-[#D1D5DB] text-left">Name</th>
                                {subjects.map(s => <th key={s} className="py-2.5 px-2 border border-[#D1D5DB] font-medium">{s}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {students.map((s, i) => (
                                <tr key={i} className={i % 2 === 0 ? 'bg-[#F9FAFB]' : 'bg-[#E9EDF4]'}>
                                    <td className="py-2.5 px-2 border border-[#D1D5DB] font-medium text-left">{s.shortName}</td>
                                    {subjects.map(sub => <td key={sub} className="py-2.5 px-2 border border-[#D1D5DB] text-gray-700">{s[sub]}</td>)}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-col mb-6">
                    <div className="h-[220px] w-full mb-1">
                        <BarChart width={752} height={220} data={students} margin={{ top: 0, right: 100, left: -20, bottom: 0 }} barCategoryGap="30%" stackOffset="expand">
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                            <XAxis dataKey="shortName" tick={{ fontSize: 10, fill: '#6B7280' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: '#6B7280' }} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} tickLine={false} axisLine={false} />
                            <RechartsTooltip isAnimationActive={false} />
                            <Legend layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: '10px', color: '#6B7280' }} iconType="square" />
                            {stackSubjects.map((sub, i) => (
                                <Bar key={sub} dataKey={sub} stackId="a" fill={CHART_COLORS[i % CHART_COLORS.length]} isAnimationActive={false} />
                            ))}
                        </BarChart>
                    </div>

                    <div className="w-full pl-[56px] pr-[100px] mt-2">
                        <table className="w-full text-center text-[10px] border-collapse">
                            <tbody>
                                <tr className="bg-[#E9EDF4]">
                                    <td className="py-1.5 px-1 border border-[#D1D5DB] font-bold text-left pl-2 text-[#4A5568] bg-[#D1D5DB] w-[70px]">Average</td>
                                    {students.map(s => <td key={s.name} className="py-1.5 px-1 border border-[#D1D5DB]">{s.avg.toFixed(2)}</td>)}
                                </tr>
                                <tr className="bg-white">
                                    <td className="py-1.5 px-1 border border-[#D1D5DB] font-bold text-left pl-2 text-[#4A5568] bg-[#D1D5DB]">Highest</td>
                                    {students.map(s => <td key={s.name} className="py-1.5 px-1 border border-[#D1D5DB]">{s.highest}</td>)}
                                </tr>
                                <tr className="bg-[#E9EDF4]">
                                    <td className="py-1.5 px-1 border border-[#D1D5DB] font-bold text-left pl-2 text-[#4A5568] bg-[#D1D5DB]">Lowest</td>
                                    {students.map(s => <td key={s.name} className="py-1.5 px-1 border border-[#D1D5DB]">{s.lowest}</td>)}
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="flex gap-4 mb-6 border-b border-t py-6 border-[#D1D5DB]">
                    <div className="flex-[0.8] h-[220px] border-r border-[#D1D5DB] pr-4">
                        <h3 className="text-center text-[13px] font-bold text-[#4A5568] mb-4">Total Score Distribution</h3>
                        <PieChart width={275} height={220}>
                            <Pie data={students} dataKey="total" nameKey="shortName" cx="50%" cy="50%" innerRadius="40%" outerRadius="75%" isAnimationActive={false} labelLine={false} label={renderCustomizedLabel}>
                                {students.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                ))}
                            </Pie>
                            <Legend layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{ fontSize: '10px', color: '#6B7280' }} iconType="square" />
                        </PieChart>
                    </div>

                    <div className="flex-[1.2] h-[220px] pl-4">
                        <h3 className="text-center text-[13px] font-bold text-[#4A5568] mb-4">Top 2 Subjects Comparison</h3>
                        <BarChart width={420} height={220} layout="vertical" data={students} margin={{ top: 0, right: 30, left: 20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />
                            <XAxis type="number" tick={{ fontSize: 10, fill: '#6B7280' }} tickLine={false} axisLine={false} />
                            <YAxis dataKey="shortName" type="category" tick={{ fontSize: 10, fill: '#6B7280' }} tickLine={false} axisLine={false} />
                            <RechartsTooltip isAnimationActive={false} />
                            <Legend align="right" verticalAlign="top" wrapperStyle={{ fontSize: '10px', paddingBottom: '10px', color: '#6B7280' }} iconType="square" />
                            {stackSubjects.slice(0, 2).map((sub, i) => (
                                <Bar key={sub} dataKey={sub} fill={CHART_COLORS[i % CHART_COLORS.length]} barSize={8} isAnimationActive={false} stackId="stack" />
                            ))}
                        </BarChart>
                    </div>
                </div>

                <div className="h-[250px] w-full mt-4">
                    <h3 className="text-center text-[13px] font-bold text-[#4A5568] mb-5">Subject Performance: {comboData.length > 0 ? `${comboData[0].student1Name} vs ${comboData[0].student2Name}` : ''}</h3>
                    <ComposedChart width={752} height={250} data={comboData} margin={{ top: 10, right: 20, left: -20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                        <XAxis dataKey="subject" tick={{ fontSize: 10, fill: '#6B7280' }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: '#6B7280' }} tickLine={false} axisLine={false} />
                        <RechartsTooltip isAnimationActive={false} />
                        <Legend verticalAlign="top" wrapperStyle={{ fontSize: '10px', paddingBottom: '20px', color: '#6B7280' }} iconType="circle" />
                        <Bar dataKey="student1" name={comboData.length > 0 ? comboData[0].student1Name : 'Student 1'} fill="#8FC2DF" barSize={35} isAnimationActive={false} />
                        <Line type="monotone" dataKey="student2" name={comboData.length > 0 ? comboData[0].student2Name : 'Student 2'} stroke="#469C9E" strokeWidth={2} dot={{ r: 4, fill: '#fff', stroke: '#469C9E', strokeWidth: 2 }} isAnimationActive={false} />
                    </ComposedChart>
                </div>
            </div>
        </div>
    );
}
