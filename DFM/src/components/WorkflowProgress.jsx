import { DFM_STATUS } from '../constants/dfmConstants.js';

const ORDERED_STAGES = [
  { key: DFM_STATUS.DRAFT, label: '1. Draft' },
  { key: DFM_STATUS.PENDING_REVIEW, label: '2. Pending Review' },
  { key: DFM_STATUS.CORRECTION_REQUIRED, label: '3. Correction Required' },
  { key: DFM_STATUS.VERIFIED, label: '4. Verified' },
  { key: DFM_STATUS.COMPLETED, label: '5. Completed' },
];

export default function WorkflowProgress({ status }) {
  const rank = {
    [DFM_STATUS.DRAFT]: 1,
    [DFM_STATUS.PENDING_REVIEW]: 2,
    [DFM_STATUS.CORRECTION_REQUIRED]: 2.5,
    [DFM_STATUS.VERIFIED]: 4,
    [DFM_STATUS.COMPLETED]: 5,
  };
  const currentRank = rank[status] ?? 1;

  return (
    <div className="scbc-workflow-track" aria-label="Workflow status progression">
      {ORDERED_STAGES.map((stage) => {
        let stateClass = '';
        if (stage.key === DFM_STATUS.CORRECTION_REQUIRED) {
          if (status === DFM_STATUS.CORRECTION_REQUIRED) {
            stateClass = 'returned';
          }
        } else if (stage.key === status) {
          stateClass = status === DFM_STATUS.COMPLETED ? 'done' : 'current';
        } else if ((rank[stage.key] ?? 0) < currentRank) {
          stateClass = 'done';
        }

        return (
          <div key={stage.key} className={`scbc-workflow-node ${stateClass}`}>
            {stage.label}
          </div>
        );
      })}
    </div>
  );
}
