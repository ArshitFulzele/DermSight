'use client';

import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { pastAnalyses } from "@/lib/data";
import { User, Calendar, Stethoscope, Bell, TrendingUp } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { useUser, useDoc, useMemoFirebase } from "@/firebase";
import { doc } from "firebase/firestore";
import { useFirestore } from "@/firebase/provider";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(
    () => (user ? doc(firestore, "users", user.uid) : null),
    [firestore, user]
  );
  const { data: userProfile, isLoading } = useDoc(userProfileRef);

  const avatarImage = PlaceHolderImages.find(img => img.id === 'avatar-1');

  const getRiskBadgeVariant = (riskLevel: string) => {
    if (riskLevel === "High") return "destructive";
    if (riskLevel === "Medium") return "secondary";
    return "default";
  };

  return (
    <div className="grid gap-6">
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center gap-4 space-y-0">
             <Avatar className="h-12 w-12">
                {avatarImage && <AvatarImage src={avatarImage.imageUrl} data-ai-hint={avatarImage.imageHint} alt={userProfile?.name || ""} />}
                <AvatarFallback>{userProfile?.name?.charAt(0) || <User />}</AvatarFallback>
              </Avatar>
            <div className="grid gap-1">
              {isLoading ? (
                <>
                  <Skeleton className="h-7 w-48" />
                  <Skeleton className="h-5 w-full" />
                </>
              ) : (
                <>
                  <CardTitle>Welcome, {userProfile?.name || 'User'}!</CardTitle>
                  <CardDescription>
                  Your personal health dashboard. Here you can start a new AI Triage and manage your health journey.
                  </CardDescription>
                </>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full sm:w-auto">
              <Link href="/triage">
                Start New AI Triage
                <Stethoscope className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
        
        <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-6">
            <Card>
            <CardHeader>
                <CardTitle>Patient Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {isLoading ? (
                <>
                  <div className="flex items-center"><User className="mr-3 h-5 w-5 text-muted-foreground" /> <Skeleton className="h-5 w-24" /></div>
                  <div className="flex items-center"><Calendar className="mr-3 h-5 w-5 text-muted-foreground" /> <Skeleton className="h-5 w-20" /></div>
                </>
              ) : userProfile ? (
                <>
                  <div className="flex items-center">
                    <User className="mr-3 h-5 w-5 text-muted-foreground" />
                    <span>{userProfile.name}</span>
                  </div>
                  <div className="flex items-center">
                    <Calendar className="mr-3 h-5 w-5 text-muted-foreground" />
                    <span>{userProfile.age} years old</span>
                  </div>
                </>
              ) : (
                <p>No profile data.</p>
              )}
            </CardContent>
            </Card>
            <Card>
            <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
                <Button variant="outline" asChild className="justify-start"><Link href="/reminders"><Bell className="mr-2 h-4 w-4"/>View Reminders</Link></Button>
                <Button variant="outline" asChild className="justify-start"><Link href="/progress"><TrendingUp className="mr-2 h-4 w-4"/>Track Progress</Link></Button>
            </CardContent>
            </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Past AI Analyses</CardTitle>
          <CardDescription>
            Review your previous triage results.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Symptoms</TableHead>
                <TableHead>Risk Level</TableHead>
                <TableHead className="text-right">Urgency Score</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pastAnalyses.map((analysis) => (
                <TableRow key={analysis.id}>
                  <TableCell className="font-medium">{analysis.date}</TableCell>
                  <TableCell>{analysis.symptoms}</TableCell>
                  <TableCell>
                    <Badge variant={getRiskBadgeVariant(analysis.riskLevel)} className="capitalize">
                      {analysis.riskLevel}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <span className="font-mono text-sm">{analysis.urgencyScore}</span>
                      <Progress value={analysis.urgencyScore} className="w-24"/>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
