import type { StudyTask } from "../types/academic";

export function createDemoTasks(today: Date): StudyTask[] {
  const due = (days: number) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days, 12);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  };
  return [
    { id: "task-demo-biology", title: "Review cell division notes", subject: "Biology", dueDate: due(2), priority: "Medium", status: "completed", deadlineType: "Assignment", studyHours: 1.5 },
    { id: "task-demo-calculus", title: "Complete problem set 6", subject: "Calculus", dueDate: due(1), priority: "High", status: "pending", deadlineType: "Assignment", studyHours: 2 },
    { id: "task-demo-history", title: "Prepare for modern history test", subject: "World History", dueDate: due(3), priority: "High", status: "pending", deadlineType: "Test", studyHours: 1.5 },
    { id: "task-demo-lab", title: "Finish lab report draft", subject: "Computer Science", dueDate: due(5), priority: "Medium", status: "pending", deadlineType: "Submission", studyHours: 2 },
    { id: "task-demo-chemistry", title: "Read chapters 8 and 9", subject: "Chemistry", dueDate: due(7), priority: "Low", status: "pending", deadlineType: "Assignment", studyHours: 1 },
    { id: "task-demo-literature", title: "Revise literary themes", subject: "English Literature", dueDate: due(1), priority: "Low", status: "completed", deadlineType: "Assignment", studyHours: 1 },
  ];
}
