interface TranscriptChunk {
  text: string;
  timestamp: Date;
  duration: number;
}

interface Meeting {
  _id: string;
  title: string;
  userId: string;
  startTime: Date;
  endTime?: Date;
  listeningStartTime?: Date;
  listeningEndTime?: Date;
  status: "active" | "completed" | "paused" | "listening" | "stopped";
  transcriptChunks: TranscriptChunk[];
  fullTranscript: string;
  createdAt: Date;
  updatedAt: Date;
}

class InMemoryStorage {
  private meetings: Map<string, Meeting> = new Map();

  createMeeting(title: string, userId: string): Meeting {
    const id = Math.random().toString(36).substr(2, 9);
    const meeting: Meeting = {
      _id: id,
      title,
      userId,
      startTime: new Date(),
      status: "active",
      transcriptChunks: [],
      fullTranscript: "",
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.meetings.set(id, meeting);
    return meeting;
  }

  getMeeting(id: string): Meeting | undefined {
    return this.meetings.get(id);
  }

  updateMeeting(id: string, updates: Partial<Meeting>): Meeting | undefined {
    const meeting = this.meetings.get(id);
    if (!meeting) return undefined;
    const updated = { ...meeting, ...updates, updatedAt: new Date() };
    this.meetings.set(id, updated);
    return updated;
  }

  addTranscriptChunk(id: string, chunk: TranscriptChunk): Meeting | undefined {
    const meeting = this.meetings.get(id);
    if (!meeting) return undefined;
    meeting.transcriptChunks.push(chunk);
    meeting.fullTranscript = (meeting.fullTranscript ? meeting.fullTranscript + " " : "") + chunk.text;
    meeting.updatedAt = new Date();
    return meeting;
  }

  endMeeting(id: string): Meeting | undefined {
    return this.updateMeeting(id, {
      status: "completed",
      endTime: new Date(),
    });
  }
}

export const storage = new InMemoryStorage();
