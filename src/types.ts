export type PackageType = {
  durationHours: number;
  maxEnergyMWh: number;
  fee: number;
  discountPercent: number;
};

export type Candidate = {
  startIndex: number;
  pkg: PackageType;
  estimatedNetSaving: number;
};

export type PurchasedPackage = {
  startIndex: number;
  durationHours: number;
  maxEnergyMWh: number;
  fee: number;
  discountPercent: number;
  allocatedEnergyMWh: number;
  realizedSaving: number;
};

export type Output = {
  totalCost: number;
  packagesPurchased: Array<{
    startIndex: number;
    durationHours: number;
    maxEnergyMWh: number;
    fee: number;
    discountPercent: number;
  }>;
  statistics: {
    totalDemandMWh: number;
    energyCoveredByPackagesMWh: number;
    spotEnergyMWh: number;
    totalFeesPaid: number;
    totalSavings: number;
  };
};