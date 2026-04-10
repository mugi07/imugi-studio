import { Preferences } from '@capacitor/preferences';

export const saveUserPrefs = async (key: string, value: string): Promise<void> => {
  await Preferences.set({ key, value });
};

export const getUserPrefs = async (key: string): Promise<string | null> => {
  const { value } = await Preferences.get({ key });
  return value;
};

export const removeUserPrefs = async (key: string): Promise<void> => {
  await Preferences.remove({ key });
};
