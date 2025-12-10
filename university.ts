/**
 * Enum representing the status of a student.
 */
enum StudentStatus {
  Active = "Active",
  Academic_Leave = "Academic_Leave",
  Graduated = "Graduated",
  Expelled = "Expelled"
}

/**
 * Enum representing the type of a course.
 */
enum CourseType {
  Mandatory = "Mandatory",
  Optional = "Optional",
  Special = "Special"
}

/**
 * Enum representing the semester.
 */
enum Semester {
  First = "First",
  Second = "Second"
}

/**
 * Enum representing possible grades. Numeric values correspond to traditional scores.
 */
enum Grade {
  Excellent = 5,
  Good = 4,
  Satisfactory = 3,
  Unsatisfactory = 2
}

/**
 * Enum listing the faculties of the university.
 */
enum Faculty {
  Computer_Science = "Computer_Science",
  Economics = "Economics",
  Law = "Law",
  Engineering = "Engineering"
}

/**
 * Interface describing a student record.
 */
interface Student {
  id: number;
  fullName: string;
  faculty: Faculty;
  year: number;
  status: StudentStatus;
  enrollmentDate: Date;
  groupNumber: string;
}

/**
 * Interface describing a course record.
 */
interface Course {
  id: number;
  name: string;
  type: CourseType;
  credits: number;
  semester: Semester;
  faculty: Faculty;
  maxStudents: number;
}

/**
 * Interface describing a grade record for a student in a course.
 */
interface GradeRecord {
  studentId: number;
  courseId: number;
  grade: Grade;
  date: Date;
  semester: Semester;
}

/**
 * Class that manages students, courses, registrations, and grades.
 */
class UniversityManagementSystem {
  private students: Student[] = [];
  private courses: Course[] = [];
  // List of registrations mapping student IDs to course IDs
  private registrations: { studentId: number; courseId: number }[] = [];
  private grades: GradeRecord[] = [];
  // Internal counters for generating unique IDs
  private studentCounter = 1;
  private courseCounter = 1;

  /**
   * Enroll a new student in the university. Generates a unique ID.
   * @param student Partial student data without id
   * @returns Newly created student record
   */
  enrollStudent(student: Omit<Student, 'id'>): Student {
    const newStudent: Student = { id: this.studentCounter++, ...student };
    this.students.push(newStudent);
    return newStudent;
  }

  /**
   * Add a new course to the system. Generates a unique course ID.
   * Note: This helper method is optional but useful for populating courses.
   */
  addCourse(course: Omit<Course, 'id'>): Course {
    const newCourse: Course = { id: this.courseCounter++, ...course };
    this.courses.push(newCourse);
    return newCourse;
  }

  /**
   * Register a student for a course if there are available seats and the faculty matches.
   * @param studentId ID of the student
   * @param courseId ID of the course
   */
  registerForCourse(studentId: number, courseId: number): void {
    const student = this.students.find(s => s.id === studentId);
    const course = this.courses.find(c => c.id === courseId);
    if (!student) {
      throw new Error(`Student with ID ${studentId} not found`);
    }
    if (student.status !== StudentStatus.Active) {
      throw new Error(`Student ${student.fullName} is not active and cannot register for courses`);
    }
    if (!course) {
      throw new Error(`Course with ID ${courseId} not found`);
    }
    // Check faculty match
    if (student.faculty !== course.faculty) {
      throw new Error(`Student faculty (${student.faculty}) does not match course faculty (${course.faculty})`);
    }
    // Check if course has space
    const registrationCount = this.registrations.filter(r => r.courseId === courseId).length;
    if (registrationCount >= course.maxStudents) {
      throw new Error(`Course ${course.name} is full`);
    }
    // Check if already registered
    const already = this.registrations.some(r => r.studentId === studentId && r.courseId === courseId);
    if (already) {
      throw new Error(`Student ${student.fullName} is already registered for course ${course.name}`);
    }
    this.registrations.push({ studentId, courseId });
  }

  /**
   * Set a grade for a student in a course. Only allowed if the student is registered.
   * @param studentId ID of the student
   * @param courseId ID of the course
   * @param grade Grade value (enum Grade)
   */
  setGrade(studentId: number, courseId: number, grade: Grade): void {
    // ensure registration
    const registered = this.registrations.some(r => r.studentId === studentId && r.courseId === courseId);
    if (!registered) {
      throw new Error(`Student ${studentId} is not registered for course ${courseId}`);
    }
    const course = this.courses.find(c => c.id === courseId);
    if (!course) {
      throw new Error(`Course with ID ${courseId} not found`);
    }
    // Remove any existing grade record for the same student and course
    this.grades = this.grades.filter(g => !(g.studentId === studentId && g.courseId === courseId));
    // Add new grade record
    this.grades.push({
      studentId,
      courseId,
      grade,
      date: new Date(),
      semester: course.semester
    });
  }

  /**
   * Update the status of a student with basic validation.
   * @param studentId ID of the student
   * @param newStatus New status to set
   */
  updateStudentStatus(studentId: number, newStatus: StudentStatus): void {
    const student = this.students.find(s => s.id === studentId);
    if (!student) {
      throw new Error(`Student with ID ${studentId} not found`);
    }
    // validation: cannot revert from Graduated or Expelled to Active
    if ((student.status === StudentStatus.Graduated || student.status === StudentStatus.Expelled) 
        && newStatus === StudentStatus.Active) {
      throw new Error(`Cannot change status from ${student.status} back to Active`);
    }
    student.status = newStatus;
  }

  /**
   * Get a list of students belonging to a specific faculty.
   * @param faculty Faculty to filter by
   * @returns Array of students in the faculty
   */
  getStudentsByFaculty(faculty: Faculty): Student[] {
    return this.students.filter(s => s.faculty === faculty);
  }

  /**
   * Get all grade records for a specific student.
   * @param studentId ID of the student
   * @returns Array of grade records
   */
  getStudentGrades(studentId: number): GradeRecord[] {
    return this.grades.filter(g => g.studentId === studentId);
  }

  /**
   * Get courses available for registration in a given faculty and semester (not full yet).
   * @param faculty Faculty offering the course
   * @param semester Semester of the course
   * @returns Array of available courses
   */
  getAvailableCourses(faculty: Faculty, semester: Semester): Course[] {
    return this.courses.filter(course => {
      return course.faculty === faculty &&
             course.semester === semester &&
             this.registrations.filter(r => r.courseId === course.id).length < course.maxStudents;
    });
  }

  /**
   * Calculate the average grade for a student across all courses.
   * @param studentId ID of the student
   * @returns Average numeric grade or 0 if no grades
   */
  calculateAverageGrade(studentId: number): number {
    const studentGrades = this.grades.filter(g => g.studentId === studentId);
    if (studentGrades.length === 0) {
      return 0;
    }
    const total = studentGrades.reduce((sum, rec) => sum + rec.grade, 0);
    return total / studentGrades.length;
  }

  /**
   * Get a list of excellent students (відмінники) for a given faculty.
   * A student is considered excellent if all their grades are Excellent (5).
   * @param faculty Faculty to filter by
   * @returns Array of students with only excellent grades
   */
  getExcellentStudentsByFaculty(faculty: Faculty): Student[] {
    return this.students.filter(student => {
      if (student.faculty !== faculty) {
        return false;
      }
      const studentGrades = this.grades.filter(g => g.studentId === student.id);
      return studentGrades.length > 0 && studentGrades.every(g => g.grade === Grade.Excellent);
    });
  }
}

// The following demonstrates basic usage of the system.
const ums = new UniversityManagementSystem();

// Add courses for demonstration
const csCourse: Course = ums.addCourse({
  name: 'Основи програмування',
  type: CourseType.Mandatory,
  credits: 4,
  semester: Semester.First,
  faculty: Faculty.Computer_Science,
  maxStudents: 30
});
const economicsCourse: Course = ums.addCourse({
  name: 'Мікроекономіка',
  type: CourseType.Mandatory,
  credits: 3,
  semester: Semester.First,
  faculty: Faculty.Economics,
  maxStudents: 25
});

// Enroll students
const student1 = ums.enrollStudent({
  fullName: 'Іван Петренко',
  faculty: Faculty.Computer_Science,
  year: 1,
  status: StudentStatus.Active,
  enrollmentDate: new Date('2024-09-01'),
  groupNumber: 'CS-101'
});
const student2 = ums.enrollStudent({
  fullName: 'Олена Іванова',
  faculty: Faculty.Computer_Science,
  year: 1,
  status: StudentStatus.Active,
  enrollmentDate: new Date('2024-09-01'),
  groupNumber: 'CS-101'
});

// Register students to courses
ums.registerForCourse(student1.id, csCourse.id);
ums.registerForCourse(student2.id, csCourse.id);

// Set grades
ums.setGrade(student1.id, csCourse.id, Grade.Excellent);
ums.setGrade(student2.id, csCourse.id, Grade.Good);

// Calculate average grade
console.log('Average grade of student1:', ums.calculateAverageGrade(student1.id));

// Get students by faculty
console.log('Computer science students:', ums.getStudentsByFaculty(Faculty.Computer_Science));

// Get excellent students by faculty
console.log('Excellent students in Computer Science:', ums.getExcellentStudentsByFaculty(Faculty.Computer_Science));
