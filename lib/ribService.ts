import { supabase } from './supabase';

export interface Rib {
  id: number;
  rib: string;
  label: string;
  full_name?: string;
}

export interface SupportInfo {
  phone: string;
  email: string;
}

export const getRibs = async (): Promise<Rib[]> => {
  const { data, error } = await supabase
    .from('ribs')
    .select('*');
  if (error) {
    console.error('Error fetching RIBs:', error);
    return [];
  }
  return data || [];
};

export const getSupportInfo = async (): Promise<SupportInfo | null> => {
  const { data, error } = await supabase
    .from('support_info')
    .select('phone, email')
    .single();
  if (error) {
    console.error('Error fetching support info:', error);
    return null;
  }
  return data as SupportInfo;
};
