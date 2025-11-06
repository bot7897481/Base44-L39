
import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trophy, Download, Medal } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function Rankings() {
  const [selectedLocation, setSelectedLocation] = useState("San Francisco");

  const { data: rankings = [], isLoading } = useQuery({
    queryKey: ['rankings'],
    queryFn: () => base44.entities.Ranking.list("combined_rank"),
    initialData: []
  });

  const { data: applications = [] } = useQuery({
    queryKey: ['all-applications'],
    queryFn: () => base44.entities.Application.list(),
    initialData: []
  });

  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  const queryClient = useQueryClient();

  // Recalculate combined ranks for a location
  const recalculateRanksMutation = useMutation({
    mutationFn: async (location) => {
      // Get all rankings for this location that are passing
      const locationRankingsToProcess = rankings.filter(r =>
        r.location === location && r.is_passing && r.is_eligible
      );

      // Get applications to get walk_in_number
      const rankedData = locationRankingsToProcess.map(r => {
        const app = applications.find(a => a.id === r.application_id);
        return {
          ...r,
          walk_in_number: app?.walk_in_number || 999999, // Use 999999 for sorting if not set
          total_score: r.total_score || 0
        };
      });

      // Sort by:
      // 1. Walk-in number (lower is better)
      // 2. Exam score (higher is better)
      // 3. Application number (lower/earlier is better)
      rankedData.sort((a, b) => {
        if (a.walk_in_number !== b.walk_in_number) {
          return a.walk_in_number - b.walk_in_number;
        }
        if (a.total_score !== b.total_score) {
          return b.total_score - a.total_score;
        }
        return a.application_number - b.application_number;
      });

      // Update combined ranks
      for (let i = 0; i < rankedData.length; i++) {
        await base44.entities.Ranking.update(rankedData[i].id, {
          combined_rank: i + 1,
          // Store the actual walk_in_number from the application, not the default 999999
          walk_in_number: applications.find(a => a.id === rankedData[i].application_id)?.walk_in_number || null
        });
      }

      return rankedData.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ['rankings'] });
      alert(`Successfully recalculated ranks for ${count} candidates!`);
    },
    onError: (error) => {
      console.error("Error recalculating ranks:", error);
      alert(`Failed to recalculate ranks: ${error.message}`);
    }
  });

  const locationRankings = rankings
    .filter(r => r.location === selectedLocation && r.is_passing && r.is_eligible)
    .sort((a, b) => (a.combined_rank || 999999) - (b.combined_rank || 999999)); // Sort by combined_rank, pushing null/undefined to end

  // Get application details for each ranking
  const enrichedRankings = locationRankings.map(r => ({
    ...r,
    application: applications.find(a => a.id === r.application_id)
  }));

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
              Candidate Rankings
            </h1>
            <p className="text-slate-600">
              Eligible candidates ranked by exam score
            </p>
          </div>
          <Button variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Export to PDF
          </Button>
        </div>

        <Card className="mb-6 border-none shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <Trophy className="w-5 h-5 text-yellow-600" />
              <div className="flex-1">
                <Label className="text-sm font-medium mb-2 block">Filter by Location</Label>
                <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                  <SelectTrigger className="w-64">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="San Francisco">San Francisco</SelectItem>
                    <SelectItem value="Sacramento">Sacramento</SelectItem>
                    <SelectItem value="Fresno">Fresno</SelectItem>
                    <SelectItem value="Reno">Reno</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-500">Total Eligible</p>
                <p className="text-3xl font-bold text-slate-900">{locationRankings.length}</p>
              </div>
              <Button
                onClick={() => recalculateRanksMutation.mutate(selectedLocation)}
                disabled={recalculateRanksMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {recalculateRanksMutation.isPending ? "Recalculating..." : "Recalculate Ranks"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Alert className="mb-6 bg-purple-50 border-purple-200">
          <AlertDescription className="text-purple-900">
            <strong>Combined Ranking System:</strong> Candidates are ranked by: (1) Walk-in number (position in line during verification), (2) Exam score (higher is better), (3) Application submission time (earlier is better).
            <br /><br />
            Click &quot;Recalculate Ranks&quot; after entering walk-in numbers to update the combined rankings.
          </AlertDescription>
        </Alert>

        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle>{selectedLocation} - Eligible Candidates</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-12">
                <p className="text-slate-600">Loading rankings...</p>
              </div>
            ) : enrichedRankings.length === 0 ? (
              <div className="text-center py-12">
                <Trophy className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">No ranked candidates for this location yet</p>
                <p className="text-sm text-slate-500 mt-2">Rankings will appear after exams are completed</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-24">Combined Rank</TableHead>
                      <TableHead className="w-32">Walk-in #</TableHead>
                      <TableHead className="w-32">App #</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Exam Score</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Valid Until</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {enrichedRankings.map((ranking) => (
                      <TableRow key={ranking.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {ranking.combined_rank !== null && ranking.combined_rank <= 3 && (
                              <Medal className={`w-5 h-5 ${
                                ranking.combined_rank === 1 ? 'text-yellow-500' :
                                ranking.combined_rank === 2 ? 'text-slate-400' :
                                'text-amber-600'
                              }`} />
                            )}
                            <span className="font-bold text-lg">#{ranking.combined_rank || '—'}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono font-semibold">
                          {ranking.application?.walk_in_number ?
                            `#${ranking.application.walk_in_number}` :
                            <Badge variant="outline" className="text-amber-600">Not Set</Badge>
                          }
                        </TableCell>
                        <TableCell className="font-mono">
                          #{String(ranking.application_number).padStart(5, '0')}
                        </TableCell>
                        <TableCell>
                          {ranking.application?.first_name} {ranking.application?.last_name}
                        </TableCell>
                        <TableCell>
                          <div>
                            <span className="font-semibold text-lg">{ranking.total_score}</span>
                            <span className="text-slate-500">/126</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={ranking.is_eligible ? "default" : "secondary"}>
                            {ranking.is_eligible ? "Eligible" : "Dispatched"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-slate-600">
                          {ranking.expires_at ? format(new Date(ranking.expires_at), 'MMM d, yyyy') : 'N/A'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
