import { ClassPickerHub } from "../components/ClassPickerHub";

export function StudentsHubPage() {
  return (
    <ClassPickerHub
      title="Students"
      description="Choose a class to open the roster, parent phones, and student reports."
      actionLabel="Open roster"
      hrefFor={(classroom) => `/classes/${classroom.id}/students`}
    />
  );
}

export function AttendanceHubPage() {
  return (
    <ClassPickerHub
      title="Attendance"
      description="Opens the marking sheet filtered to attendance. Present, absent, and late stay on the same grid."
      actionLabel="Mark attendance"
      hrefFor={(classroom) => `/classes/${classroom.id}/grid?type=ATTENDANCE`}
    />
  );
}

export function MarkingHubPage() {
  return (
    <ClassPickerHub
      title="Marking"
      description="Open a class marking sheet for homework, notebooks, tests, and attendance."
      actionLabel="Open marking sheet"
      hrefFor={(classroom) => `/classes/${classroom.id}/grid`}
    />
  );
}

export function HomeworkHubPage() {
  return (
    <ClassPickerHub
      title="Homework"
      description="Opens today’s daily homework columns. Create a task from the marking sheet if none exists."
      actionLabel="Open homework"
      hrefFor={(classroom) => `/classes/${classroom.id}/grid?type=DAILY_HOMEWORK`}
    />
  );
}

export function ReportsHubPage() {
  return (
    <ClassPickerHub
      title="Class reports"
      description="One row per student for attendance, homework, notebook checks, and test averages. Open a row for that student’s report."
      actionLabel="Open class report"
      hrefFor={(classroom) => `/classes/${classroom.id}/report`}
    />
  );
}

export function DefaultersHubPage() {
  return (
    <ClassPickerHub
      title="Defaulters"
      description="Students with repeated not-done or not-checked work in the lookback window."
      actionLabel="View defaulters"
      hrefFor={(classroom) => `/classes/${classroom.id}/defaulters`}
    />
  );
}
