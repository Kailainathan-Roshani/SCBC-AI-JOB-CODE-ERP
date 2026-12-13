import Swal from 'sweetalert2';

const baseCorporateConfig = {
  customClass: {
    popup: 'swal2-corporate-popup',
    title: 'swal2-corporate-title',
    htmlContainer: 'swal2-corporate-html',
    confirmButton: 'swal2-corporate-confirm',
    cancelButton: 'swal2-corporate-cancel',
  },
  buttonsStyling: false,
};

export function showSuccess(title, text) {
  return Swal.fire({
    ...baseCorporateConfig,
    icon: 'success',
    iconColor: '#34d399',
    title,
    text,
    confirmButtonText: 'Continue',
  });
}

export function showError(title, text) {
  return Swal.fire({
    ...baseCorporateConfig,
    icon: 'error',
    iconColor: '#fb7185',
    title,
    text,
    confirmButtonText: 'Dismiss',
  });
}

export function showWarning(title, text) {
  return Swal.fire({
    ...baseCorporateConfig,
    icon: 'warning',
    iconColor: '#f0cd67',
    title,
    text,
    confirmButtonText: 'Understood',
  });
}

export async function confirmDelete(itemLabel = 'this record') {
  const result = await Swal.fire({
    ...baseCorporateConfig,
    customClass: {
      ...baseCorporateConfig.customClass,
      confirmButton: 'swal2-corporate-danger',
    },
    icon: 'warning',
    iconColor: '#fb7185',
    title: 'Confirm Deletion',
    text: `Are you sure you want to permanently delete ${itemLabel}? This action cannot be undone.`,
    showCancelButton: true,
    confirmButtonText: 'Yes, Delete',
    cancelButtonText: 'Cancel',
    reverseButtons: true,
  });
  return result.isConfirmed;
}

export async function confirmAction(title, text, confirmText = 'Confirm') {
  const result = await Swal.fire({
    ...baseCorporateConfig,
    icon: 'question',
    iconColor: '#22d3ee',
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: 'Cancel',
    reverseButtons: true,
  });
  return result.isConfirmed;
}
