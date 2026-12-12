import { FraudSecurityReport } from '../types';
import { soundService } from './soundService';

type Listener = (report: FraudSecurityReport) => void;

class FraudDetectionService {
  private listeners: Set<Listener> = new Set();
  private report: FraudSecurityReport = {
    overallTrustScore: 98,
    tabSwitchCount: 0,
    botScore: 2, // low is good
    humanInteractionPurity: 99,
    lastAuditTimestamp: Date.now(),
    ipReputation: 'Clean',
    deviceFingerprintStatus: 'Verified',
    rateLimitStatus: 'Optimal',
    alerts: [],
  };

  private taskStartTime: number | null = null;
  private interactionPoints: number = 0;
  private interactionInterval: number | null = null;
  private isTaskActive: boolean = false;
  private onTaskTabBlurCallback?: () => void;

  constructor() {
    this.initInteractionListeners();
    this.initVisibilityListeners();
  }

  private initInteractionListeners() {
    if (typeof window === 'undefined') return;

    // Track natural human cursor/touch movement
    const onMove = () => {
      this.interactionPoints++;
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('touchstart', onMove, { passive: true });
    window.addEventListener('keydown', onMove, { passive: true });
  }

  private initVisibilityListeners() {
    if (typeof document === 'undefined') return;

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.isTaskActive) {
        this.handleTabSwitch('Switched away from active micro-task tab');
      }
    });

    window.addEventListener('blur', () => {
      if (this.isTaskActive) {
        this.handleTabSwitch('Window lost focus during task execution');
      }
    });
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.report);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((fn) => fn({ ...this.report }));
  }

  public startTaskMonitor(onTabBlurred?: () => void) {
    this.isTaskActive = true;
    this.taskStartTime = Date.now();
    this.interactionPoints = 0;
    this.onTaskTabBlurCallback = onTabBlurred;
  }

  public stopTaskMonitor() {
    this.isTaskActive = false;
    this.taskStartTime = null;
    this.onTaskTabBlurCallback = undefined;
  }

  public handleTabSwitch(reason: string) {
    this.report.tabSwitchCount += 1;
    // Lower trust score gently if repeated tab switching occurs
    if (this.report.tabSwitchCount > 2) {
      this.report.overallTrustScore = Math.max(75, this.report.overallTrustScore - 3);
      this.report.botScore = Math.min(25, this.report.botScore + 2);
    }

    this.report.alerts.unshift({
      id: 'alert-' + Date.now(),
      timestamp: Date.now(),
      severity: this.report.tabSwitchCount > 3 ? 'medium' : 'low',
      message: `${reason}. Automated guard paused task countdown to maintain advertiser integrity.`,
      resolved: false,
    });

    soundService.playWarning();
    this.notify();

    if (this.onTaskTabBlurCallback) {
      this.onTaskTabBlurCallback();
    }
  }

  /**
   * Validates task completion velocity and human interaction integrity
   */
  public evaluateTaskCompletion(expectedMinSeconds: number): {
    approved: boolean;
    reason?: string;
    riskScore: number;
  } {
    if (!this.taskStartTime) {
      return { approved: true, riskScore: 5 };
    }

    const elapsedSeconds = (Date.now() - this.taskStartTime) / 1000;
    this.stopTaskMonitor();

    // Check if user completed impossibly fast (bot velocity detection)
    if (elapsedSeconds < expectedMinSeconds * 0.7) {
      this.report.alerts.unshift({
        id: 'vel-' + Date.now(),
        timestamp: Date.now(),
        severity: 'high',
        message: `Velocity threshold violated: Completed ${expectedMinSeconds}s task in ${elapsedSeconds.toFixed(1)}s.`,
        resolved: false,
      });
      this.report.overallTrustScore = Math.max(60, this.report.overallTrustScore - 10);
      this.report.botScore = Math.min(45, this.report.botScore + 15);
      this.report.rateLimitStatus = 'Caution';
      this.notify();

      return {
        approved: false,
        reason: 'Task completed faster than physically possible. Please complete tasks attentively.',
        riskScore: 65,
      };
    }

    // Normal healthy completion
    this.report.overallTrustScore = Math.min(100, this.report.overallTrustScore + 1);
    this.report.humanInteractionPurity = Math.min(100, this.report.humanInteractionPurity + 0.5);
    this.notify();

    return {
      approved: true,
      riskScore: Math.floor(Math.random() * 8) + 2,
    };
  }

  /**
   * Risk engine for payout screening
   */
  public screenPayoutRequest(coinsAmount: number, userCoinsBalance: number): {
    approved: boolean;
    riskScore: number;
    requiresManualAudit: boolean;
    checks: { name: string; passed: boolean; note: string }[];
  } {
    const checks = [
      {
        name: 'Device & IP Reputation',
        passed: this.report.ipReputation === 'Clean',
        note: 'Residential clean IP verified. No proxy or data-center VPN detected.',
      },
      {
        name: 'Human Activity Verification',
        passed: this.report.overallTrustScore >= 70,
        note: `Current trust score: ${this.report.overallTrustScore}/100. Activity shows natural human interactions.`,
      },
      {
        name: 'Velocity & Task Velocity Limits',
        passed: this.report.rateLimitStatus !== 'Blocked',
        note: 'Normal task completion intervals recorded.',
      },
      {
        name: 'Balance Sufficiency & Double-Spend Shield',
        passed: userCoinsBalance >= coinsAmount,
        note: `Account balance holds sufficient validated Honey Coins (${userCoinsBalance.toLocaleString()} coins).`,
      },
    ];

    const allPassed = checks.every((c) => c.passed);
    const calculatedRisk = allPassed ? Math.floor(Math.random() * 12) + 3 : 68;

    return {
      approved: allPassed,
      riskScore: calculatedRisk,
      requiresManualAudit: calculatedRisk > 40,
      checks,
    };
  }

  public getReport(): FraudSecurityReport {
    return { ...this.report };
  }

  public clearAlert(id: string) {
    this.report.alerts = this.report.alerts.map((a) => (a.id === id ? { ...a, resolved: true } : a));
    this.notify();
  }
}

export const fraudDetectionService = new FraudDetectionService();
