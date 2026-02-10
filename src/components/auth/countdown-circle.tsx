"use client";

import { useTheme } from 'next-themes';
import {
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
  ResponsiveContainer,
} from 'recharts';

interface CountdownCircleProps {
  progress: number;
}

export function CountdownCircle({ progress }: CountdownCircleProps) {
  const data = [{ name: 'progress', value: progress }];

  return (
    <ResponsiveContainer width={40} height={40}>
      <RadialBarChart
        innerRadius="80%"
        outerRadius="100%"
        data={data}
        startAngle={90}
        endAngle={-270}
        barSize={8}
      >
        <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
        <RadialBar
          background={{ fill: 'hsl(var(--border))' }}
          dataKey="value"
          fill="hsl(var(--primary))"
          cornerRadius={10}
        />
      </RadialBarChart>
    </ResponsiveContainer>
  );
}
