/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ActivityItem, ActivityCategory } from "../types";

// CO2 emission factors in kg per unit
export const FACTORS = {
  car: 0.21,        // per km
  metro: 0.04,      // per km
  meat: 3.3,        // per meal
  veg: 1.1,         // per meal
  electricity: 0.82, // per kWh
  lpg: 12.7        // per cylinder refill
};

// Logical daily boundary limits for system validation & security
export const UPPER_LIMITS = {
  car: 500,         // max km/day
  metro: 500,       // max km/day
  meat: 10,         // max meals/day
  veg: 10,          // max meals/day
  electricity: 100, // max kWh/day
  lpg: 5            // max cylinders/day
};

/**
 * Validates whether an input value falls within safe operational constraints.
 * This is key to preventing buffer issues or massive chart layout breakages.
 */
export function validateLimit(field: keyof typeof UPPER_LIMITS, value: number): { valid: boolean; max: number } {
  const max = UPPER_LIMITS[field];
  return {
    valid: value >= 0 && value <= max,
    max
  };
}

/**
 * Checks if a date string is in the future relative to the local system time.
 */
export function isFutureDate(dateStr: string): boolean {
  if (!dateStr) return false;
  const today = new Date();
  today.setHours(23, 59, 59, 999); // Allow log dates of current day
  const targetDate = new Date(dateStr);
  return targetDate > today;
}

/**
 * Calculates local CO2 emissions for logged values.
 */
export function calculateEmission(type: 'car' | 'metro' | 'meat' | 'veg' | 'electricity' | 'lpg', amount: number): number {
  if (amount < 0) return 0;
  const factor = FACTORS[type] || 0;
  return Number((amount * factor).toFixed(2));
}

/**
 * Calculates current month aggregates based on activity logs.
 */
export function calculateMonthlyAggregates(activities: ActivityItem[]) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  let totalCO2 = 0;
  let transportCO2 = 0;
  let foodCO2 = 0;
  let utilitiesCO2 = 0;

  activities.forEach(item => {
    const parts = item.date.split('-');
    if (parts.length !== 3) return;
    const itemDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    
    if (itemDate.getFullYear() === currentYear && itemDate.getMonth() === currentMonth) {
      totalCO2 += item.co2;
      if (item.category === 'transport') {
        transportCO2 += item.co2;
      } else if (item.category === 'food') {
        foodCO2 += item.co2;
      } else if (item.category === 'utilities') {
        utilitiesCO2 += item.co2;
      }
    }
  });

  return {
    monthlyTotal: Number(totalCO2.toFixed(1)),
    breakdown: {
      transport: Number(transportCO2.toFixed(1)),
      food: Number(foodCO2.toFixed(1)),
      utilities: Number(utilitiesCO2.toFixed(1))
    }
  };
}
