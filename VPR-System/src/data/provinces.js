export const PROVINCES = [
  {
    name: 'Western',
    districts: ['Colombo', 'Gampaha', 'Kalutara'],
  },
  {
    name: 'Central',
    districts: ['Kandy', 'Matale', 'Nuwara Eliya'],
  },
  {
    name: 'Southern',
    districts: ['Galle', 'Matara', 'Hambantota'],
  },
  {
    name: 'Northern',
    districts: ['Jaffna', 'Kilinochchi', 'Mannar', 'Mullaitivu', 'Vavuniya'],
  },
  {
    name: 'Eastern',
    districts: ['Trincomalee', 'Batticaloa', 'Ampara'],
  },
  {
    name: 'North Western',
    districts: ['Kurunegala', 'Puttalam'],
  },
  {
    name: 'North Central',
    districts: ['Anuradhapura', 'Polonnaruwa'],
  },
  {
    name: 'Uva',
    districts: ['Badulla', 'Monaragala'],
  },
  {
    name: 'Sabaragamuwa',
    districts: ['Ratnapura', 'Kegalle'],
  },
];

export function getDistrictsByProvince(provinceName) {
  const found = PROVINCES.find((p) => p.name === provinceName);
  return found ? found.districts : [];
}
