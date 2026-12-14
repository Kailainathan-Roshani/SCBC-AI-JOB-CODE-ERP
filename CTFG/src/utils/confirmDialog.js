import Swal from 'sweetalert2';

const baseConfig = {
  customClass: {
    popup: 'ctfg-swal-popup',
    title: 'ctfg-swal-title',
    htmlContainer: 'ctfg-swal-html',
    confirmButton: 'ctfg-swal-confirm',
    cancelButton: 'ctfg-swal-cancel',
  },
  buttonsStyling: false,
  reverseButtons: true,
};

export const confirmDelete = async (entityLabel = 'this record') => {
  const result = await Swal.fire({
    ...baseConfig,
    icon: 'warning',
    iconColor: '#F87171',
    title: 'Confirm Deletion',
    text: `Are you sure you want to permanently delete ${entityLabel}? This action cannot be undone.`,
    showCancelButton: true,
    confirmButtonText: 'Yes, Delete',
    cancelButtonText: 'Cancel',
    customClass: {
      ...baseConfig.customClass,
      confirmButton: 'ctfg-swal-danger',
    },
  });
  return result.isConfirmed;
};

