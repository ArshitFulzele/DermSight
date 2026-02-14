import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { reminders } from "@/lib/data";
import { Bell, Calendar, PlusCircle, Pill } from "lucide-react";
import { format } from "date-fns";

export default function RemindersPage() {
    const todayReminders = reminders.filter(r => !r.completed);
    const pastReminders = reminders.filter(r => r.completed);

    return (
        <div className="grid gap-6">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Upcoming Reminders</CardTitle>
                        <CardDescription>
                            Stay on top of your schedule for {format(new Date(), 'PPP')}.
                        </CardDescription>
                    </div>
                    <Button>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add Reminder
                    </Button>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {todayReminders.length > 0 ? todayReminders.map((reminder) => (
                            <div key={reminder.id} className="flex items-center p-4 rounded-lg border bg-card">
                                <Checkbox id={`reminder-${reminder.id}`} className="mr-4"/>
                                <div className="flex-1 flex items-center justify-between">
                                    <div className="flex items-center">
                                        {reminder.type === 'Appointment' ? <Calendar className="h-5 w-5 mr-3 text-primary"/> : <Pill className="h-5 w-5 mr-3 text-accent"/>}
                                        <div>
                                            <p className="font-medium">{reminder.title}</p>
                                            <p className="text-sm text-muted-foreground">{reminder.type}</p>
                                        </div>
                                    </div>
                                    <p className="font-semibold text-primary">{reminder.time}</p>
                                </div>
                            </div>
                        )) : (
                           <div className="text-center py-10 text-muted-foreground flex flex-col items-center gap-2">
                             <Bell className="h-8 w-8"/>
                             <p>No upcoming reminders for today.</p>
                           </div>
                        )}
                    </div>
                </CardContent>
            </Card>
             <Card>
                <CardHeader>
                    <CardTitle>Completed Reminders</CardTitle>
                    <CardDescription>
                        A log of your past reminders.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {pastReminders.map((reminder) => (
                            <div key={reminder.id} className="flex items-center p-4 rounded-lg border bg-muted/50">
                                <Checkbox id={`reminder-${reminder.id}`} checked className="mr-4"/>
                                <div className="flex-1 flex items-center justify-between opacity-60">
                                    <div className="flex items-center">
                                       {reminder.type === 'Appointment' ? <Calendar className="h-5 w-5 mr-3 text-muted-foreground"/> : <Pill className="h-5 w-5 mr-3 text-muted-foreground"/>}
                                        <div>
                                            <p className="font-medium line-through">{reminder.title}</p>
                                            <p className="text-sm text-muted-foreground">{reminder.type}</p>
                                        </div>
                                    </div>
                                    <p className="font-semibold text-muted-foreground line-through">{reminder.time}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
