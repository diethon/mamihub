// Deterministic application adapter, never presented as a real-provider smoke test.
export const locationFixture = {
  provinces: async () => [{ code: '01', name: 'Thành phố Hà Nội' }, { code: '79', name: 'Thành phố Hồ Chí Minh' }],
  wards: async code => code === '01' ? [{ code: '00004', name: 'Phường Ba Đình', provinceCode: '01' }] : [{ code: '26734', name: 'Phường Sài Gòn', provinceCode: '79' }],
  async validate(provinceCode, wardCode) {
    const province = (await this.provinces()).find(p => p.code === provinceCode);
    const ward = (await this.wards(provinceCode)).find(w => w.code === wardCode);
    if (!province || !ward) throw new Error('Invalid fixture administrative code');
    return { provinceCode, provinceName: province.name, wardCode, wardName: ward.name };
  },
};
export const placesFixture = {
  autocomplete: async () => [{ placeId: 'W:123', description: '12 Nguyễn Huệ, Việt Nam', mainText: '12 Nguyễn Huệ', secondaryText: 'Việt Nam' }],
  detail: () => ({ placeId: 'W:123', formattedAddress: '12 Nguyễn Huệ, Việt Nam', latitude: 10.77, longitude: 106.7 }),
};
