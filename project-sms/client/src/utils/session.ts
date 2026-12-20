export const getCurrentAcademicSession = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  if (month < 3) {
    return `${year - 1}-${year}`;
  } else {
    return `${year}-${year + 1}`;
  }
};
