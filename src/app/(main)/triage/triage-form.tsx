'use client';

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import {
  aiChatbotSymptomGathering,
  ChatbotSymptomGatheringOutput,
} from "@/ai/flows/ai-chatbot-symptom-gathering";
import {
  aiImageAnalysisForTriage,
  AiImageAnalysisForTriageOutput,
} from "@/ai/flows/ai-image-analysis-for-triage";
import {
  multimodalRiskAssessment,
  MultimodalRiskAssessmentOutput,
} from "@/ai/flows/ai-multimodal-risk-assessment";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useUser, useDoc, useMemoFirebase } from "@/firebase";
import { doc, } from "firebase/firestore";
import { useFirestore } from "@/firebase/provider";
import { Loader2, Bot, User, Check, Image as ImageIcon, Upload, Send, AlertTriangle, ShieldCheck, ShieldAlert, FileWarning, ArrowRight } from "lucide-react";
import { Separator } from "@/components/ui/separator";

type TriageStep = 'chat' | 'image' | 'summary';

type Message = {
  role: 'user' | 'ai';
  content: string;
};

export function TriageForm() {
  const [step, setStep] = useState<TriageStep>('chat');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const { user } = useUser();
  const firestore = useFirestore();
  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [firestore, user]);
  const { data: userProfile } = useDoc(userProfileRef);

  // Chat state
  const [messages, setMessages] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState("");
  const [gatheredInfo, setGatheredInfo] = useState<ChatbotSymptomGatheringOutput['gatheredInfo'] | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Image state
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [imageAnalysisResult, setImageAnalysisResult] = useState<AiImageAnalysisForTriageOutput | null>(null);

  // Summary state
  const [riskAssessmentResult, setRiskAssessmentResult] = useState<MultimodalRiskAssessmentOutput | null>(null);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTo({ top: scrollAreaRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages]);
  
  useEffect(() => {
    // Initial bot message
    handleChatSubmit();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChatSubmit = async (lastUserMessage?: string) => {
    const newMessages: Message[] = lastUserMessage
      ? [...messages, { role: 'user', content: lastUserMessage }]
      : messages;

    if (lastUserMessage) {
      setMessages(newMessages);
      setUserInput('');
    }
    
    setIsLoading(true);

    try {
      const response = await aiChatbotSymptomGathering({
        ...gatheredInfo,
        lastUserMessage: lastUserMessage || null,
        conversationHistory: newMessages,
      });

      setMessages([...newMessages, { role: 'ai', content: response.aiResponse }]);
      setGatheredInfo(response.gatheredInfo);

      if (response.isConversationComplete) {
        toast({
          title: "Symptom gathering complete!",
          description: "Please proceed to the next step.",
        });
        setTimeout(() => setStep('image'), 2000);
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Chatbot Error',
        description:
          'Could not get a response from the AI. Please try again.',
      });
      if (lastUserMessage) {
        setMessages(messages); // Revert optimistic update
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files).slice(0, 3);
      setImageFiles(files);
      const previews = files.map(file => URL.createObjectURL(file));
      setImagePreviews(previews);
    }
  };
  
  const toBase64 = (file: File) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });

  const analyzeImages = async () => {
    if (imageFiles.length === 0) {
      toast({ title: "No images selected", description: "Please upload at least one image.", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    try {
      const imageUris = await Promise.all(imageFiles.map(toBase64));
      const result = await aiImageAnalysisForTriage({ imageUris });
      setImageAnalysisResult(result);
    } catch (error) {
      toast({ title: "Image Analysis Failed", description: "The AI could not process the images.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const generateRiskAssessment = async () => {
    if (!gatheredInfo || !imageAnalysisResult || !userProfile) return;
    setIsLoading(true);
    try {
        const chatbotSummary = Object.entries(gatheredInfo)
            .filter(([, value]) => value)
            .map(([key, value]) => `${key}: ${value}`)
            .join(', ');

        const result = await multimodalRiskAssessment({
            chatbotSummary,
            imageClassification: imageAnalysisResult.overallClassification,
            patientAge: userProfile.age,
            patientName: userProfile.name,
        });
        setRiskAssessmentResult(result);
        setStep('summary');
    } catch (error) {
        toast({ title: "Risk Assessment Failed", description: "The AI could not generate the assessment.", variant: "destructive" });
    } finally {
        setIsLoading(false);
    }
  };

  const renderStepper = () => {
    const stepsConfig = [
      { name: 'Symptom Chat', status: step === 'chat' ? 'current' : 'complete' },
      { name: 'Image Analysis', status: step === 'image' ? 'current' : step === 'summary' ? 'complete' : 'upcoming' },
      { name: 'Triage Summary', status: step === 'summary' ? 'current' : 'upcoming' },
    ];
    return (
        <div className="mb-8 flex items-center justify-between">
            {stepsConfig.map((s, index) => (
                <div key={s.name} className="flex items-center">
                    <div className={cn("flex size-8 items-center justify-center rounded-full text-sm font-bold", 
                        s.status === 'complete' ? 'bg-primary text-primary-foreground' : 
                        s.status === 'current' ? 'border-2 border-primary bg-primary/10 text-primary' : 
                        'border bg-secondary text-muted-foreground')}>
                        {s.status === 'complete' ? <Check className="size-5" /> : index + 1}
                    </div>
                    <p className={cn("ml-3 font-medium", s.status === 'current' ? 'text-primary' : 'text-muted-foreground')}>{s.name}</p>
                    {index < stepsConfig.length - 1 && <Separator className="w-10 sm:w-20 ml-4" />}
                </div>
            ))}
        </div>
    );
  };

  const renderChatStep = () => (
    <div>
      <ScrollArea className="h-80 w-full rounded-md border p-4" ref={scrollAreaRef}>
        {messages.map((message, index) => (
          <div key={index} className={cn("mb-4 flex items-start gap-3", message.role === 'user' ? "justify-end" : "")}>
            {message.role === 'ai' && <div className="p-2 rounded-full bg-primary/20"><Bot className="size-5 text-primary" /></div>}
            <div className={cn("max-w-sm rounded-lg p-3", message.role === 'user' ? "bg-primary text-primary-foreground" : "bg-muted")}>
              {message.content}
            </div>
            {message.role === 'user' && <div className="p-2 rounded-full bg-muted"><User className="size-5 text-foreground" /></div>}
          </div>
        ))}
         {isLoading && step === 'chat' && <div className="flex justify-center"><Loader2 className="animate-spin text-primary" /></div>}
      </ScrollArea>
      <div className="mt-4 flex gap-2">
        <Input
          value={userInput}
          onChange={(e) => setUserInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && userInput.trim() && handleChatSubmit(userInput)}
          placeholder="Type your message..."
          disabled={isLoading || step !== 'chat'}
        />
        <Button onClick={() => handleChatSubmit(userInput)} disabled={!userInput.trim() || isLoading || step !== 'chat'}>
          <Send className="size-4" />
        </Button>
      </div>
    </div>
  );

  const renderImageStep = () => (
    <div>
        <div className="grid gap-4 md:grid-cols-2">
            <div>
                <h3 className="font-semibold mb-2">Upload Images</h3>
                <p className="text-sm text-muted-foreground mb-4">Upload up to 3 photos of the affected area for analysis. For best results, use clear, well-lit images.</p>
                <div className="relative border-2 border-dashed rounded-lg p-6 text-center hover:border-primary transition-colors">
                    <ImageIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <label htmlFor="file-upload" className="mt-2 block text-sm font-medium text-primary cursor-pointer">
                        <span>Click to upload</span>
                        <Input id="file-upload" type="file" className="sr-only" multiple accept="image/*" onChange={handleImageUpload} disabled={isLoading}/>
                    </label>
                    <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                    {imagePreviews.map((src, i) => <Image key={i} src={src} alt={`preview ${i}`} width={100} height={100} className="rounded-md object-cover aspect-square"/>)}
                </div>
                {imageFiles.length > 0 && (
                    <Button onClick={analyzeImages} disabled={isLoading} className="mt-4 w-full">
                        {isLoading ? <Loader2 className="animate-spin mr-2" /> : <Upload className="mr-2" />}
                        Analyze {imageFiles.length} Image{imageFiles.length > 1 && 's'}
                    </Button>
                )}
            </div>
            <div>
                <h3 className="font-semibold mb-2">Analysis Result</h3>
                {isLoading && !imageAnalysisResult ? (
                    <div className="flex h-full items-center justify-center"><Loader2 className="size-8 animate-spin text-primary"/></div>
                ) : imageAnalysisResult ? (
                    <div className="space-y-4">
                        <Alert variant={imageAnalysisResult.overallClassification === 'Unknown' ? 'destructive' : 'default'}>
                            <AlertTitle className="flex items-center gap-2">
                               {imageAnalysisResult.overallClassification === 'Unknown' ? <FileWarning/> : <ShieldCheck />}
                               {imageAnalysisResult.message}
                            </AlertTitle>
                            <AlertDescription>
                                Broad Classification: <Badge>{imageAnalysisResult.overallClassification}</Badge>
                            </AlertDescription>
                        </Alert>

                        <ScrollArea className="h-64">
                            <div className="space-y-4 pr-4">
                            {imageAnalysisResult.imageAnalyses.map((analysis, i) => (
                                <Card key={i}>
                                    <CardContent className="p-4">
                                        <Image src={analysis.highlightedImageUrl} alt={`Analysis ${i}`} width={300} height={200} className="rounded-md w-full object-contain" />
                                        <p className="text-sm mt-2 text-muted-foreground">{analysis.highlightDescription}</p>
                                    </CardContent>
                                </Card>
                            ))}
                            </div>
                        </ScrollArea>
                        
                        <Button onClick={generateRiskAssessment} disabled={isLoading} className="w-full">
                            {isLoading ? <Loader2 className="animate-spin mr-2" /> : <ArrowRight className="mr-2" />}
                            Proceed to Triage Summary
                        </Button>
                        <p className="text-xs text-center text-muted-foreground">{imageAnalysisResult.disclaimer}</p>
                    </div>
                ) : (
                    <div className="flex h-full items-center justify-center rounded-lg border border-dashed text-muted-foreground">
                        <p>Awaiting image analysis...</p>
                    </div>
                )}
            </div>
        </div>
    </div>
  );

  const renderSummaryStep = () => {
    if (isLoading && !riskAssessmentResult) {
        return <div className="flex justify-center p-10"><Loader2 className="size-10 animate-spin text-primary"/></div>;
    }
    if (!riskAssessmentResult) {
        return <div className="text-center p-10 text-muted-foreground">Could not generate assessment.</div>;
    }
    const riskIcon = riskAssessmentResult.riskLevel === 'High' ? <ShieldAlert className="text-destructive"/> : riskAssessmentResult.riskLevel === 'Medium' ? <AlertTriangle className="text-yellow-500"/> : <ShieldCheck className="text-green-500"/>;

    return (
        <Card className="max-w-2xl mx-auto">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">{riskIcon} Triage Summary</CardTitle>
                <CardDescription>Based on the information provided, here is the AI-generated assessment.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                    <Card>
                        <CardHeader><CardTitle>Risk Level</CardTitle></CardHeader>
                        <CardContent>
                            <Badge variant={riskAssessmentResult.riskLevel === 'High' ? 'destructive' : 'default'} className="text-lg px-4 py-1">{riskAssessmentResult.riskLevel}</Badge>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle>Urgency Score</CardTitle></CardHeader>
                        <CardContent className="space-y-2">
                             <p className="text-3xl font-bold">{riskAssessmentResult.urgencyScore}</p>
                             <Progress value={riskAssessmentResult.urgencyScore} />
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle>AI Confidence</CardTitle></CardHeader>
                        <CardContent className="space-y-2">
                           <p className="text-3xl font-bold">{riskAssessmentResult.aiConfidenceScore}</p>
                           <Progress value={riskAssessmentResult.aiConfidenceScore} />
                        </CardContent>
                    </Card>
                </div>
                <div>
                    <h4 className="font-semibold mb-2">Recommended Next Steps</h4>
                    <p>{riskAssessmentResult.recommendation}</p>
                </div>
                 <Alert variant="destructive">
                    <FileWarning className="h-4 w-4" />
                    <AlertTitle>Disclaimer</AlertTitle>
                    <AlertDescription>
                        {riskAssessmentResult.disclaimer} Always consult a healthcare professional for medical advice.
                    </AlertDescription>
                </Alert>
                <Button onClick={() => window.location.href='/dashboard'} className="w-full">Back to Dashboard</Button>
            </CardContent>
        </Card>
    );
  };
  
  return (
    <div className="w-full">
      {step !== 'summary' && renderStepper()}
      {step === 'chat' && renderChatStep()}
      {step === 'image' && renderImageStep()}
      {step === 'summary' && renderSummaryStep()}
    </div>
  );
}
