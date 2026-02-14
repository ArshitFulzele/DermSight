'use client';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { progressLogs } from "@/lib/data";
import { PlusCircle } from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
} from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { format, parseISO } from "date-fns";

const chartData = progressLogs.map(log => ({
    date: format(parseISO(log.date), 'MMM d'),
    status: log.status === 'Improving' ? 3 : log.status === 'Same' ? 2 : 1,
})).reverse();

const chartConfig = {
  status: {
    label: "Status",
  },
  improving: {
    label: "Improving",
    color: "hsl(var(--chart-2))",
  },
  same: {
    label: "Same",
    color: "hsl(var(--chart-4))",
  },
  worsening: {
    label: "Worsening",
    color: "hsl(var(--chart-5))",
  },
} satisfies ChartConfig;


export default function ProgressPage() {

    const getStatusBadgeVariant = (status: string) => {
        if (status === "Improving") return "default";
        if (status === "Same") return "secondary";
        return "destructive";
    };

    return (
        <div className="grid gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>Symptom Progress Tracker</CardTitle>
                    <CardDescription>Visualize your symptom progress over the last few entries.</CardDescription>
                </CardHeader>
                <CardContent>
                     <ChartContainer config={chartConfig} className="h-[250px] w-full">
                        <BarChart
                            accessibilityLayer
                            data={chartData}
                            margin={{
                                top: 20,
                                right: 20,
                                bottom: 20,
                                left: 20,
                            }}
                        >
                            <CartesianGrid vertical={false} />
                            <XAxis
                                dataKey="date"
                                tickLine={false}
                                tickMargin={10}
                                axisLine={false}
                            />
                             <YAxis
                                tickLine={false}
                                axisLine={false}
                                tickMargin={10}
                                ticks={[1, 2, 3]}
                                tickFormatter={(value) => {
                                    if (value === 1) return 'Worsening';
                                    if (value === 2) return 'Same';
                                    if (value === 3) return 'Improving';
                                    return '';
                                }}
                            />
                            <ChartTooltip
                                cursor={false}
                                content={<ChartTooltipContent
                                    formatter={(value) => {
                                        if (value === 1) return 'Worsening';
                                        if (value === 2) return 'Same';
                                        if (value === 3) return 'Improving';
                                        return '';
                                    }}
                                />}
                            />
                            <Bar dataKey="status" radius={8}>
                                {chartData.map((entry) => (
                                     <rect key={entry.date} fill={entry.status === 3 ? "hsl(var(--chart-2))" : entry.status === 2 ? "hsl(var(--chart-4))" : "hsl(var(--chart-5))"} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ChartContainer>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Progress Log</CardTitle>
                        <CardDescription>
                        A detailed history of your symptom status.
                        </CardDescription>
                    </div>
                    <Button>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add Log
                    </Button>
                </CardHeader>
                <CardContent>
                <Table>
                    <TableHeader>
                    <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Notes</TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {progressLogs.map((log) => (
                        <TableRow key={log.id}>
                        <TableCell className="font-medium">{format(parseISO(log.date), 'PPP')}</TableCell>
                        <TableCell>
                            <Badge variant={getStatusBadgeVariant(log.status)}>
                            {log.status}
                            </Badge>
                        </TableCell>
                        <TableCell>{log.notes}</TableCell>
                        </TableRow>
                    ))}
                    </TableBody>
                </Table>
                </CardContent>
            </Card>
        </div>
    )
}
