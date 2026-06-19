import '../core/init.js';
import { signUp } from '../core/auth.js';
import { redirectIfAuthenticated, getDashboardForRole } from '../core/guards.js';
import { getDepartments } from '../services/event.service.js';
import { getAuthErrorMessage } from '../core/errors.js';
import { showToast } from '../components/toast.js';
import { initNavbar } from '../components/navbar.js';

initNavbar();
redirectIfAuthenticated();

const form = document.getElementById('register-form');
const submitBtn = document.getElementById('register-submit');
const deptSelect = document.getElementById('department');

// Validation functions
function validateField(field, validator, errorElementId, errorMessage) {
  const errorElement = document.getElementById(errorElementId);
  const isValid = validator(field.value);
  
  if (!isValid) {
    field.classList.add('form-input--error');
    if (errorElement) {
      errorElement.textContent = errorMessage;
    }
    return false;
  } else {
    field.classList.remove('form-input--error');
    if (errorElement) {
      errorElement.textContent = '';
    }
    return true;
  }
}

function validateDisplayName(value) {
  return value.trim().length >= 2;
}

function validateStudentId(value) {
  const cleaned = value.replace(/\D/g, '');
  return cleaned.length === 10;
}

function validateEmail(value) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(value.trim());
}

function validatePhone(value) {
  const phoneRegex = /^[\d\-\(\)\s]{10,}$/;
  return phoneRegex.test(value.trim());
}

function validateDepartment(value) {
  return value && value !== '';
}

function validateAcademicYear(value) {
  return value && value !== '';
}

function validatePassword(value) {
  return value.length >= 6;
}

function validateConfirmPassword(password, confirmPassword) {
  return password === confirmPassword && password.length >= 6;
}

// Real-time validation
const fieldValidators = {
  displayName: { validator: validateDisplayName, errorId: 'displayName-error', message: 'Please enter your full name (at least 2 characters).' },
  studentId: { validator: validateStudentId, errorId: 'studentId-error', message: 'Please enter a valid 10-digit student ID.' },
  email: { validator: validateEmail, errorId: 'email-error', message: 'Please enter a valid email address.' },
  phone: { validator: validatePhone, errorId: 'phone-error', message: 'Please enter a valid phone number.' },
  department: { validator: validateDepartment, errorId: 'department-error', message: 'Please select your department.' },
  academicYear: { validator: validateAcademicYear, errorId: 'academicYear-error', message: 'Please select your academic year.' },
  password: { validator: validatePassword, errorId: 'password-error', message: 'Password must be at least 6 characters.' },
  confirmPassword: { validator: (value) => validateConfirmPassword(form.password.value, value), errorId: 'confirmPassword-error', message: 'Passwords do not match.' }
};

// Add real-time validation listeners
Object.keys(fieldValidators).forEach(fieldName => {
  const field = form[fieldName];
  if (field) {
    field.addEventListener('blur', () => {
      validateField(field, fieldValidators[fieldName].validator, fieldValidators[fieldName].errorId, fieldValidators[fieldName].message);
    });
    
    field.addEventListener('input', () => {
      if (field.classList.contains('form-input--error')) {
        validateField(field, fieldValidators[fieldName].validator, fieldValidators[fieldName].errorId, fieldValidators[fieldName].message);
      }
    });
  }
});

// Populate departments
(async () => {
  const departments = await getDepartments();
  departments.forEach((dept) => {
    const opt = document.createElement('option');
    opt.value = dept.id;
    opt.textContent = dept.name;
    deptSelect?.appendChild(opt);
  });
})();

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  // Clear previous errors
  document.querySelectorAll('.form-error').forEach(el => el.textContent = '');
  document.querySelectorAll('.form-input').forEach(el => el.classList.remove('form-input--error'));
  
  // Validate all fields
  const displayName = form.displayName.value.trim();
  const studentId = form.studentId.value.trim();
  const email = form.email.value.trim();
  const phone = form.phone.value.trim();
  const password = form.password.value;
  const confirmPassword = form.confirmPassword.value;
  const departmentId = form.department.value;
  const academicYear = form.academicYear.value;

  let isValid = true;
  
  isValid = validateField(form.displayName, validateDisplayName, 'displayName-error', 'Please enter your full name (at least 2 characters).') && isValid;
  isValid = validateField(form.studentId, validateStudentId, 'studentId-error', 'Please enter a valid 10-digit student ID.') && isValid;
  isValid = validateField(form.email, validateEmail, 'email-error', 'Please enter a valid email address.') && isValid;
  isValid = validateField(form.phone, validatePhone, 'phone-error', 'Please enter a valid phone number.') && isValid;
  isValid = validateField(form.department, validateDepartment, 'department-error', 'Please select your department.') && isValid;
  isValid = validateField(form.academicYear, validateAcademicYear, 'academicYear-error', 'Please select your academic year.') && isValid;
  isValid = validateField(form.password, validatePassword, 'password-error', 'Password must be at least 6 characters.') && isValid;
  isValid = validateField(form.confirmPassword, (value) => validateConfirmPassword(password, value), 'confirmPassword-error', 'Passwords do not match.') && isValid;

  if (!isValid) {
    showToast('Please fix the errors above.', 'error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span class="spinner"></span> Creating account…';

  try {
    await signUp({ 
      email, 
      password, 
      displayName, 
      departmentId,
      studentId,
      phone,
      academicYear
    });
    showToast('Account created successfully! Welcome to Eventora.', 'success');
    setTimeout(() => {
      window.location.href = getDashboardForRole('student');
    }, 1500);
  } catch (error) {
    showToast(getAuthErrorMessage(error), 'error');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Create account';
  }
});
