import { QueueRepository } from '../repositories/QueueRepository';
import { LaneRepository } from '../repositories/LaneRepository';
import { RecordRepository } from '../repositories/RecordRepository';
import { MissedService } from './MissedService';
import { v4 as uuidv4 } from 'uuid';
import type { DailyStats, StatsData, LaneStatus } from '../../shared/types';

export const StatsService = {
  getTodayStats(): {
    waiting: number;
    processing: number;
    completed: number;
    missed: number;
    avgWaitTime: number;
  } {
    const stats = QueueRepository.getTodayStats();
    return {
      waiting: stats.waiting,
      processing: stats.processing,
      completed: stats.completed,
      missed: stats.missed,
      avgWaitTime: stats.avgWaitTime
    };
  },

  getLaneStats(): Array<{
    id: string;
    name: string;
    status: LaneStatus;
    currentTicket?: any;
    todayCompleted: number;
  }> {
    const lanes = LaneRepository.list();
    const today = new Date();
    const todayRecords = RecordRepository.list(today);
    const callingTickets = QueueRepository.findByStatus('calling');
    const processingTickets = QueueRepository.listProcessing();

    return lanes.map((lane) => {
      const todayCompleted = todayRecords.filter(
        (r) => r.laneId === lane.id && r.result !== 'pending'
      ).length;

      const currentTicket =
        callingTickets.find((t) => t.assignedLaneId === lane.id) ||
        processingTickets.find((t) => t.assignedLaneId === lane.id) ||
        undefined;

      return {
        id: lane.id,
        name: lane.name,
        status: lane.status,
        currentTicket,
        todayCompleted
      };
    });
  },

  getWeeklyStats(): DailyStats[] {
    const stats: DailyStats[] = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const dailyStats = RecordRepository.getDailyStats(date);
      const queueStats = QueueRepository.getTodayStats();

      stats.push({
        date: dailyStats.date,
        totalTickets: queueStats.total,
        completedTickets: dailyStats.total,
        missedTickets: queueStats.missed,
        voidedTickets: queueStats.voided,
        passRate: dailyStats.passRate,
        avgWaitTime: queueStats.avgWaitTime
      });
    }

    return stats;
  },

  getMissedStats(): { todayMissed: number; totalMissed: number; autoVoided: number } {
    return MissedService.getMissedStats();
  },

  getEfficiencyStats(): {
    dailyThroughput: number;
    avgInspectionTime: number;
    passRate: number;
    laneUtilization: Array<{ laneId: string; laneName: string; utilization: number }>;
  } {
    const today = new Date();
    const todayRecords = RecordRepository.list(today);
    const dailyStats = RecordRepository.getDailyStats(today);
    const lanes = LaneRepository.list();

    const completedToday = todayRecords.filter(
      (r) => r.result !== 'pending'
    ).length;

    const workHours = 9;
    const dailyThroughput = completedToday / workHours;

    let totalInspectionTime = 0;
    let completedCount = 0;

    for (const record of todayRecords) {
      if (record.certificateIssuedAt) {
        const duration =
          (record.certificateIssuedAt.getTime() - record.inspectionDate.getTime()) / 60000;
        totalInspectionTime += duration;
        completedCount++;
      }
    }

    const avgInspectionTime = completedCount > 0 ? totalInspectionTime / completedCount : 0;

    const laneUtilization = lanes.map((lane) => {
      const laneRecords = todayRecords.filter((r) => r.laneId === lane.id);
      const totalItemDuration = lane.items.reduce((sum, item) => sum + item.duration, 0);
      const totalWorkMinutes = workHours * 60;
      const usedMinutes = laneRecords.length * totalItemDuration;
      const utilization = totalWorkMinutes > 0 ? (usedMinutes / totalWorkMinutes) * 100 : 0;

      return {
        laneId: lane.id,
        laneName: lane.name,
        utilization: Math.round(utilization * 10) / 10
      };
    });

    return {
      dailyThroughput: Math.round(dailyThroughput * 10) / 10,
      avgInspectionTime: Math.round(avgInspectionTime * 10) / 10,
      passRate: dailyStats.passRate,
      laneUtilization
    };
  }
};
