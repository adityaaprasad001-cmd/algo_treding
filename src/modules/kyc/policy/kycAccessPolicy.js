import { KYC_STATUS } from '../constants/kycConstants';

/**
 * CENTRAL KYC ACCESS POLICY — the only place KYC status influences access.
 *
 * Default policy for this frontend phase: every status allows normal application access.
 * KYC state never gates strategies, positions, orders or the Kill Switch, and no trading
 * component reads KYC status. Adjust this table (or swap in a backend-provided policy) to
 * change behaviour in one place.
 */
export const KYC_ACCESS_POLICY = Object.freeze({
  NOT_STARTED: {
    tradingAccess: true,
    allowKycEditing: true,
    allowSubmission: true,
    redirectTo: null,
    notice: {
      tone: 'info',
      title: 'KYC not started',
      text: 'Complete account verification to prepare for the live-trading review. Trading controls remain available in this demo.',
    },
    chip: { tone: 'neutral', label: 'KYC not started' },
  },
  IN_PROGRESS: {
    tradingAccess: true,
    allowKycEditing: true,
    allowSubmission: true,
    redirectTo: null,
    notice: { tone: 'info', title: 'KYC in progress', text: 'Some verification sections are still pending.' },
    chip: { tone: 'info', label: 'KYC in progress' },
  },
  SUBMITTED: {
    tradingAccess: true,
    allowKycEditing: false,
    allowSubmission: false,
    redirectTo: '/kyc/status',
    notice: { tone: 'info', title: 'KYC submitted', text: 'Your application has been received and is queued for review.' },
    chip: { tone: 'info', label: 'KYC submitted' },
  },
  UNDER_REVIEW: {
    tradingAccess: true,
    allowKycEditing: false,
    allowSubmission: false,
    redirectTo: '/kyc/status',
    notice: {
      tone: 'warning',
      title: 'KYC under review',
      text: 'Your application is being reviewed. Sections are locked until a decision is recorded.',
    },
    chip: { tone: 'warning', label: 'KYC under review' },
  },
  ACTION_REQUIRED: {
    tradingAccess: true,
    allowKycEditing: true,
    allowSubmission: true,
    redirectTo: null,
    notice: {
      tone: 'warning',
      title: 'KYC action required',
      text: 'A reviewer requested a correction. Update the affected section and resubmit.',
    },
    chip: { tone: 'warning', label: 'KYC action required' },
  },
  APPROVED: {
    tradingAccess: true,
    allowKycEditing: false,
    allowSubmission: false,
    redirectTo: null,
    notice: { tone: 'success', title: 'KYC approved (simulated)', text: 'Verification approved in demo mode.' },
    chip: { tone: 'success', label: 'KYC approved' },
  },
  REJECTED: {
    tradingAccess: true,
    allowKycEditing: true,
    allowSubmission: true,
    redirectTo: null,
    notice: {
      tone: 'danger',
      title: 'KYC rejected (simulated)',
      text: 'The application was rejected in demo mode. Review the reason and resubmit when ready.',
    },
    nextSteps: [
      'Review the reviewer note on the status screen',
      'Update the affected sections',
      'Resubmit from the Review & submit screen',
    ],
    chip: { tone: 'danger', label: 'KYC rejected' },
  },
});

export function getKycAccess(status) {
  return KYC_ACCESS_POLICY[status] || KYC_ACCESS_POLICY[KYC_STATUS.NOT_STARTED];
}
