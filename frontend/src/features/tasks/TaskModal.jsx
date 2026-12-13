import TaskCreate from './TaskCreate.jsx';
import TaskDetail from './TaskDetail.jsx';

export default function TaskModal({ taskId, ...props }) {
  return taskId ? <TaskDetail taskId={taskId} {...props} /> : <TaskCreate {...props} />;
}
