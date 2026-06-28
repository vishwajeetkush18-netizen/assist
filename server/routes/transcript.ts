import { RequestHandler } from "express";
import { Meeting } from "../models/Meeting";
import { storage } from "../storage";

export const createMeeting: RequestHandler = async (req, res) => {
  try {
    const { title, userId } = req.body;

    if (!title || !userId) {
      return res.status(400).json({ error: "Title and userId are required" });
    }

    try {
      const meeting = new Meeting({
        title,
        userId,
        startTime: new Date(),
        status: "active",
      });
      await meeting.save();
      return res.status(201).json(meeting);
    } catch (dbError) {
      // Fallback to in-memory storage if MongoDB fails
      console.warn("Using in-memory storage for meeting");
      const meeting = storage.createMeeting(title, userId);
      return res.status(201).json(meeting);
    }
  } catch (error) {
    console.error("Error creating meeting:", error);
    res.status(500).json({ error: "Failed to create meeting" });
  }
};

export const getMeeting: RequestHandler = async (req, res) => {
  try {
    const { meetingId } = req.params;
    try {
      const meeting = await Meeting.findById(meetingId);
      if (meeting) return res.json(meeting);
    } catch (dbError) {
      // Ignore DB errors and try storage
    }

    // Fallback to in-memory storage
    const meeting = storage.getMeeting(meetingId);
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    res.json(meeting);
  } catch (error) {
    console.error("Error fetching meeting:", error);
    res.status(500).json({ error: "Failed to retrieve meeting" });
  }
};

export const endMeeting: RequestHandler = async (req, res) => {
  try {
    const { meetingId } = req.params;
    try {
      const meeting = await Meeting.findByIdAndUpdate(
        meetingId,
        {
          status: "completed",
          endTime: new Date(),
          updatedAt: new Date(),
        },
        { new: true }
      );
      if (meeting) return res.json(meeting);
    } catch (dbError) {
      // Ignore DB errors and try storage
    }

    // Fallback to in-memory storage
    const meeting = storage.endMeeting(meetingId);
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    res.json(meeting);
  } catch (error) {
    console.error("Error ending meeting:", error);
    res.status(500).json({ error: "Failed to end meeting" });
  }
};

export const getTranscript: RequestHandler = async (req, res) => {
  try {
    const { meetingId } = req.params;
    let meeting;
    try {
      meeting = await Meeting.findById(meetingId);
    } catch (dbError) {
      // Try storage fallback
      meeting = storage.getMeeting(meetingId);
    }
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    res.json({
      meetingId,
      fullTranscript: meeting.fullTranscript,
      chunks: meeting.transcriptChunks,
      totalChunks: meeting.transcriptChunks.length,
    });
  } catch (error) {
    console.error("Error fetching transcript:", error);
    res.status(500).json({ error: "Failed to retrieve transcript" });
  }
};

export const addTranscriptChunk: RequestHandler = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const { text, duration } = req.body;

    if (!text) {
      return res.status(400).json({ error: "Text is required" });
    }

    try {
      const meeting = await Meeting.findByIdAndUpdate(
        meetingId,
        {
          $push: {
            transcriptChunks: {
              text,
              timestamp: new Date(),
              duration: duration || 0,
            },
          },
          $set: {
            fullTranscript: (await Meeting.findById(meetingId))?.fullTranscript + " " + text,
            updatedAt: new Date(),
          },
        },
        { new: true }
      );
      if (meeting) return res.json(meeting);
    } catch (dbError) {
      // Try storage fallback
    }

    // Fallback to in-memory storage
    const chunk = {
      text,
      timestamp: new Date(),
      duration: duration || 0,
    };
    const meeting = storage.addTranscriptChunk(meetingId, chunk);
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }

    res.json(meeting);
  } catch (error) {
    console.error("Error adding transcript chunk:", error);
    res.status(500).json({ error: "Failed to add transcript chunk" });
  }
};

export const startListening: RequestHandler = async (req, res) => {
  try {
    const { meetingId } = req.body;

    if (!meetingId) {
      return res.status(400).json({ error: "meetingId is required" });
    }

    try {
      const meeting = await Meeting.findByIdAndUpdate(
        meetingId,
        {
          status: "listening",
          listeningStartTime: new Date(),
          updatedAt: new Date(),
        },
        { new: true }
      );
      if (meeting) return res.json({ message: "Listening started", meeting });
    } catch (dbError) {
      // Try storage fallback
    }

    // Fallback to in-memory storage
    const meeting = storage.updateMeeting(meetingId, {
      status: "listening",
      listeningStartTime: new Date(),
    });
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }

    res.json({ message: "Listening started", meeting });
  } catch (error) {
    console.error("Error starting listening:", error);
    res.status(500).json({ error: "Failed to start listening" });
  }
};

export const stopListening: RequestHandler = async (req, res) => {
  try {
    const { meetingId } = req.body;

    if (!meetingId) {
      return res.status(400).json({ error: "meetingId is required" });
    }

    try {
      const meeting = await Meeting.findByIdAndUpdate(
        meetingId,
        {
          status: "stopped",
          listeningEndTime: new Date(),
          updatedAt: new Date(),
        },
        { new: true }
      );
      if (meeting) return res.json({ message: "Listening stopped", meeting });
    } catch (dbError) {
      // Try storage fallback
    }

    // Fallback to in-memory storage
    const meeting = storage.updateMeeting(meetingId, {
      status: "stopped",
      listeningEndTime: new Date(),
    });
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }

    res.json({ message: "Listening stopped", meeting });
  } catch (error) {
    console.error("Error stopping listening:", error);
    res.status(500).json({ error: "Failed to stop listening" });
  }
};
