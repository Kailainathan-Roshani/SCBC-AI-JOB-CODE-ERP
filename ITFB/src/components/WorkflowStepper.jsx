import { ITFB_STATUS } from '../constants/statuses.js';
import { WORKFLOW_STEPS } from '../constants/workflow.js';

const ORDER_INDEX = {
  [ITFB_STATUS.DRAFT]: 0,
  [ITFB_STATUS.PENDING_VERIFICATION]: 1,
  [ITFB_STATUS.CORRECTION_REQUIRED]: 1,
  [ITFB_STATUS.READY_FOR_RAMIS]: 2,
  [ITFB_STATUS.SUBMITTED_TO_RAMIS]: 3,
  [ITFB_STATUS.COMPLETED]: 4,
};

export default function WorkflowStepper({ status }) {
  const currentIdx = ORDER_INDEX[status] ?? 0;
  const isReturned = status === ITFB_STATUS.CORRECTION_REQUIRED;

  return (
    <div className="scbc-workflow-track">
      {WORKFLOW_STEPS.map((stepStatus, idx) => {
        let stateClass = '';
        if (idx < currentIdx) {
          stateClass = 'done';
        } else if (idx === currentIdx) {
          stateClass = isReturned ? 'returned' : 'current';
        }

        const label =
          idx === 1 && isReturned ? ITFB_STATUS.CORRECTION_REQUIRED : stepStatus;

        return (
          <div key={stepStatus} className={`scbc-workflow-node ${stateClass}`}>
            <div className="small text-uppercase opacity-75" style={{ fontSize: '0.66rem' }}>
              Stage {idx + 1}
            </div>
            <div className="mt-1">{label}</div>
          </div>
        );
      })}
    </div>
  );
}
