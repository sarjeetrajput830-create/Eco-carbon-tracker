/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from "vitest";
import { 
  FACTORS, 
  UPPER_LIMITS, 
  validateLimit, 
  isFutureDate, 
  calculateEmission,
  calculateMonthlyAggregates
} from "../lib/carbonUtils";
import { ActivityItem } from "../types";

describe("🌍 EcoTrack Carbon Metrics Engine Tests", () => {

  describe("🔑 Factor Conversions Math Checks", () => {
    it("should carry accurate greenhouse multiplication factors", () => {
      expect(FACTORS.car).toBe(0.21);
      expect(FACTORS.metro).toBe(0.04);
      expect(FACTORS.meat).toBe(3.3);
      expect(FACTORS.veg).toBe(1.1);
      expect(FACTORS.electricity).toBe(0.82);
      expect(FACTORS.lpg).toBe(12.7);
    });

    it("should compute accurate emissions values based on input quantities", () => {
      // 100km car travel * 0.21 co2 = 21 kg CO2
      expect(calculateEmission('car', 100)).toBe(21);
      
      // 50km public metro transit * 0.04 co2 = 2 kg CO2
      expect(calculateEmission('metro', 50)).toBe(2);
      
      // 3 meat meals * 3.3 co2 = 9.9 kg CO2
      expect(calculateEmission('meat', 3)).toBe(9.9);
      
      // 5 vegetarian meals * 1.1 co2 = 5.5 kg CO2
      expect(calculateEmission('veg', 5)).toBe(5.5);

      // 10 kWh electricity * 0.82 = 8.2 kg CO2
      expect(calculateEmission('electricity', 10)).toBe(8.2);

      // 1 LPG Cylinder * 12.7 = 12.7 kg
      expect(calculateEmission('lpg', 1)).toBe(12.7);
    });

    it("should return 0 emissions for zero or sub-zero amounts", () => {
      expect(calculateEmission('car', 0)).toBe(0);
      expect(calculateEmission('car', -10)).toBe(0);
    });
  });

  describe("🔒 Security Input Boundaries & Limits", () => {
    it("should permit numeric values within bounds", () => {
      expect(validateLimit('car', 150).valid).toBe(true);
      expect(validateLimit('meat', 3).valid).toBe(true);
      expect(validateLimit('electricity', 45).valid).toBe(true);
    });

    it("should reject numeric inputs that cross logical thresholds", () => {
      expect(validateLimit('car', UPPER_LIMITS.car + 1).valid).toBe(false);
      expect(validateLimit('meat', UPPER_LIMITS.meat + 1).valid).toBe(false);
      expect(validateLimit('electricity', UPPER_LIMITS.electricity + 1).valid).toBe(false);
      expect(validateLimit('car', -5).valid).toBe(false);
    });
  });

  describe("📅 Future Date Validation Logs Guard", () => {
    it("should flag dates in the future as invalid", () => {
      const future = new Date();
      future.setDate(future.getDate() + 5);
      const futureStr = future.toISOString().split('T')[0];
      expect(isFutureDate(futureStr)).toBe(true);
    });

    it("should approve current and historical dates", () => {
      const todayStr = new Date().toISOString().split('T')[0];
      expect(isFutureDate(todayStr)).toBe(false);
      expect(isFutureDate("2026-06-15")).toBe(false);
      expect(isFutureDate("2020-01-01")).toBe(false);
    });
  });

  describe("📊 Carbon Aggregates Summation & Segmentation", () => {
    it("should return zero aggregates for an empty logs list", () => {
      const aggregates = calculateMonthlyAggregates([]);
      expect(aggregates.monthlyTotal).toBe(0);
      expect(aggregates.breakdown.transport).toBe(0);
      expect(aggregates.breakdown.food).toBe(0);
      expect(aggregates.breakdown.utilities).toBe(0);
    });

    it("should reject items from other months or years even with correct categories", () => {
      const today = new Date();
      const currentYear = today.getFullYear();
      const currentMonth = today.getMonth(); // 0-indexed
      
      // Calculate other month date parts safely
      const targetMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const targetYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      
      const wrongMonthPart = String(targetMonth + 1).padStart(2, '0');
      
      const rawActivities: ActivityItem[] = [
        {
          id: "other-month",
          date: `${targetYear}-${wrongMonthPart}-10`,
          category: 'transport',
          type: 'Car Travel',
          amount: 100,
          unit: 'km',
          co2: 21.0
        }
      ];

      const aggregates = calculateMonthlyAggregates(rawActivities);
      expect(aggregates.monthlyTotal).toBe(0);
      expect(aggregates.breakdown.transport).toBe(0);
    });

    it("should group emissions correctly for current monthly ranges", () => {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      
      const rawActivities: ActivityItem[] = [
        {
          id: "1",
          date: `${yyyy}-${mm}-05`,
          category: 'transport',
          type: 'Car Travel',
          amount: 100,
          unit: 'km',
          co2: 21.0
        },
        {
          id: "2",
          date: `${yyyy}-${mm}-06`,
          category: 'food',
          type: 'Meat Meal',
          amount: 2,
          unit: 'meals',
          co2: 6.6
        },
        {
          id: "3",
          date: `${yyyy}-${mm}-07`,
          category: 'utilities',
          type: 'Electricity Usage',
          amount: 20,
          unit: 'kWh',
          co2: 16.4
        },
        // Old log from previous year - should be skipped from monthly sums
        {
          id: "4",
          date: `${yyyy - 1}-05-01`,
          category: 'transport',
          type: 'Car Travel',
          amount: 200,
          unit: 'km',
          co2: 42.0
        }
      ];

      const aggregates = calculateMonthlyAggregates(rawActivities);
      expect(aggregates.monthlyTotal).toBe(44.0);
      expect(aggregates.breakdown.transport).toBe(21.0);
      expect(aggregates.breakdown.food).toBe(6.6);
      expect(aggregates.breakdown.utilities).toBe(16.4);
    });
  });

});
