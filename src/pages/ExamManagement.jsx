import React, { useState } from "react";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Calendar, Users, Plus, BookOpen } from "lucide-react";
import { format } from "date-fns";

export default function ExamManagement() {
  const queryClient = useQueryClient();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newSession, setNewSession] = useState({
    location: "",
    session_date: "",
    start_time: "",
    end_time: "",
    room_number: "",
    capacity: "",
    proctor_email: ""
  });

  const { data: examSessions = [], isLoading } = useQuery({
    queryKey: ['exam-sessions'],
    queryFn: () => base44.entities.ExamSession.list("-session_date"),
    initialData: []
  });

  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  const createSessionMutation = useMutation({
    mutationFn: (data) => base44.entities.ExamSession.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exam-sessions'] });
      setShowCreateDialog(false);
      setNewSession({
        location: "",
        session_date: "",
        start_time: "",
        end_time: "",
        room_number: "",
        capacity: "",
        proctor_email: ""
      });
      alert("Exam session created successfully!");
    }
  });

  const handleCreateSession = () => {
    createSessionMutation.mutate({
      ...newSession,
      capacity: parseInt(newSession.capacity),
      status: "Scheduled"
    });
  };

  if (!user || (user.user_type !== "Admin" && user.user_type !== "Coordinator")) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-12 text-center">
            <p className="text-slate-600">Access Denied</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
              Exam Management
            </h1>
            <p className="text-slate-600">
              Manage exam sessions and monitor test administration
            </p>
          </div>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 gap-2">
                <Plus className="w-4 h-4" />
                Create Exam Session
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Exam Session</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Location *</Label>
                    <Select value={newSession.location} onValueChange={(val) => setNewSession({...newSession, location: val})}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select location" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="San Francisco">San Francisco</SelectItem>
                        <SelectItem value="Sacramento">Sacramento</SelectItem>
                        <SelectItem value="Fresno">Fresno</SelectItem>
                        <SelectItem value="Reno">Reno</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Session Date *</Label>
                    <Input 
                      type="date" 
                      value={newSession.session_date}
                      onChange={(e) => setNewSession({...newSession, session_date: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Start Time *</Label>
                    <Input 
                      type="time" 
                      value={newSession.start_time}
                      onChange={(e) => setNewSession({...newSession, start_time: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label>End Time *</Label>
                    <Input 
                      type="time" 
                      value={newSession.end_time}
                      onChange={(e) => setNewSession({...newSession, end_time: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Room Number *</Label>
                    <Input 
                      value={newSession.room_number}
                      onChange={(e) => setNewSession({...newSession, room_number: e.target.value})}
                      placeholder="e.g., Room 101"
                    />
                  </div>
                  <div>
                    <Label>Capacity *</Label>
                    <Input 
                      type="number" 
                      value={newSession.capacity}
                      onChange={(e) => setNewSession({...newSession, capacity: e.target.value})}
                      placeholder="e.g., 50"
                    />
                  </div>
                </div>

                <div>
                  <Label>Proctor Email</Label>
                  <Input 
                    type="email"
                    value={newSession.proctor_email}
                    onChange={(e) => setNewSession({...newSession, proctor_email: e.target.value})}
                    placeholder="proctor@local39.org"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleCreateSession}
                    disabled={!newSession.location || !newSession.session_date || !newSession.capacity || createSessionMutation.isPending}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {createSessionMutation.isPending ? "Creating..." : "Create Session"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle>Exam Sessions ({examSessions.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {examSessions.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 mb-2">No exam sessions scheduled yet</p>
                <p className="text-sm text-slate-500">Create your first exam session to get started</p>
              </div>
            ) : (
              <div className="space-y-4">
                {examSessions.map((session) => (
                  <div key={session.id} className="border border-slate-200 rounded-lg p-4 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-slate-900">
                          {session.location} - Room {session.room_number}
                        </h3>
                        <p className="text-sm text-slate-600 mt-1">
                          {format(new Date(session.session_date), 'MMMM d, yyyy')} • {session.start_time} - {session.end_time}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="outline">
                            <Users className="w-3 h-3 mr-1" />
                            {session.capacity} seats
                          </Badge>
                          <Badge>{session.status}</Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Question Bank Management */}
        <Card className="mt-8 border-none shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Question Bank</CardTitle>
              <Button variant="outline" onClick={() => window.location.href = createPageUrl("QuestionBank")}>
                <BookOpen className="w-4 h-4 mr-2" />
                Manage Questions
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-slate-600 text-sm">
              Add and manage exam questions for the 5 sections: Reading, Math Computation, Applied Math, Language, and Aptitude
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}