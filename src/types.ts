/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ActivityCategory = 'transport' | 'food' | 'utilities';

export interface ActivityItem {
  id: string;
  date: string;
  category: ActivityCategory;
  type: string;
  amount: number;
  unit: string;
  co2: number;
}

export interface EcoTip {
  title: string;
  icon: string;
  desc: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'danger' | 'info';
}
