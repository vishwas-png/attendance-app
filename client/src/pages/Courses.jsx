const Courses = ({ courses }) => {

  if (!courses) {
    return (
      <div className="flex items-center justify-center h-48">
        <p className="text-gray-500 text-lg">Loading courses...</p>
      </div>
    );
  }

  if (courses.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow p-12 text-center">
        <p className="text-6xl mb-4">📚</p>
        <h3 className="text-xl font-semibold text-gray-700">No Courses Yet</h3>
        <p className="text-gray-400 mt-2">You haven't created any courses yet.</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">
        My Courses
        <span className="ml-3 text-sm font-normal bg-blue-100 text-blue-700 px-3 py-1 rounded-full">
          {courses.length} total
        </span>
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {courses.map((course) => (
          <div key={course.courseId} className="bg-white rounded-2xl shadow hover:shadow-md transition-shadow p-6">

            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-bold text-gray-800">{course.name}</h3>
                <span className="text-sm text-gray-500 font-mono bg-gray-100 px-2 py-0.5 rounded mt-1 inline-block">
                  {course.code}
                </span>
              </div>
              <span className="bg-green-100 text-green-700 text-sm px-3 py-1 rounded-full">
                Active
              </span>
            </div>

            <div className="flex items-center gap-2 text-gray-600">
              <span>👥</span>
              <span className="text-sm">
                {course.enrolledStudents?.length || 0} students enrolled
              </span>
            </div>

            {course.enrolledStudents && course.enrolledStudents.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-400 font-medium mb-2">ENROLLED STUDENTS</p>
                <div className="flex flex-wrap gap-2">
                  {course.enrolledStudents.slice(0, 5).map((student, i) => (
                    <span key={i} className="bg-blue-50 text-blue-700 text-xs px-2 py-1 rounded-full">
                      {student.username || student}
                    </span>
                  ))}
                  {course.enrolledStudents.length > 5 && (
                    <span className="bg-gray-100 text-gray-500 text-xs px-2 py-1 rounded-full">
                      +{course.enrolledStudents.length - 5} more
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Courses;