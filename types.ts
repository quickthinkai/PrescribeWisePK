
export type Language = 'en' | 'ur';

export interface Alternative {
  brandName: string;
  manufacturer: string;
  approxPricePKR: number;
  pricePerItem: string; 
  visualDescriptor: string;
  imageUrl?: string;
}

export interface PrescribedMedicine {
  originalName: string;
  activeIngredient: string;
  strength: string;
  dosageForm: string;
  dosageInstruction: string;
  frequency: string;
  duration: string;
  purpose: string;
  suggestedBrandPrice?: number;
  suggestedBrandPricePerItem?: string;
  alternatives: Alternative[];
  uncertaintyNote?: string;
}

export interface AnalysisResult {
  medicines: PrescribedMedicine[];
  confidenceLevel: 'low' | 'medium' | 'high';
  disclaimer: string;
  summaryNote?: string;
  recommendedFoods: string[];
  restrictedFoods: string[];
}

export enum AppStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export interface SelectionState {
  [medicineIndex: number]: {
    alternativeIndex: number;
    quantity: number;
  };
}
