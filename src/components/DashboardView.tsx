/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { User as FirebaseUser } from "firebase/auth";
import { ActivityItem, ActivityCategory, EcoTip } from "../types";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { 
  Plus, Minus, Trash2, Calendar, ShieldAlert, BadgeInfo, 
  HelpCircle, CheckCircle, Car, Flame, Zap, Salad, Beef, 
  Share2, Lightbulb, Compass, TrendingUp, Sparkles, LogOut,
  Download, Settings
} from "lucide-react";

interface DashboardViewProps {
  currentUser: FirebaseUser;
  showToast: (message: string, type?: 'success' | 'danger' | 'info') => void;
  onLogout: () => void;
}

import { 
  FACTORS, 
  UPPER_LIMITS, 
  validateLimit, 
  isFutureDate, 
  calculateEmission, 
  calculateMonthlyAggregates 
} from "../lib/carbonUtils";

const DEFAULT_MONTHLY_CO2_TARGET = 375.0;

export default function DashboardView({ currentUser, showToast, onLogout }: DashboardViewProps) {
  // Activity state
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [activeTab, setActiveTab] = useState<'transport' | 'diet' | 'utilities'>('transport');
  const [currentFilter, setCurrentFilter] = useState<'all' | ActivityCategory>('all');
  const [customMonthlyTarget, setCustomMonthlyTarget] = useState<number>(DEFAULT_MONTHLY_CO2_TARGET);
  const [showTargetSettings, setShowTargetSettings] = useState(false);
  const [tempTargetInput, setTempTargetInput] = useState('375');

  // Input states (Form values)
  const [activityDate, setActivityDate] = useState('');
  const [inputCar, setInputCar] = useState('');
  const [inputMetro, setInputMetro] = useState('');
  const [inputMeat, setInputMeat] = useState(0);
  const [inputVeg, setInputVeg] = useState(0);
  const [inputElectricity, setInputElectricity] = useState('');
  const [inputLpg, setInputLpg] = useState(0);

  // AI Insights state
  const [personalizedTips, setPersonalizedTips] = useState<Array<{
    title: string;
    saving: number;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    desc: string;
    icon: string;
  }> | null>(null);
  const [isGeneratingTips, setIsGeneratingTips] = useState(false);
  const [analyzedCategory, setAnalyzedCategory] = useState<string | null>(null);
  const [analyzedPastWeekCO2, setAnalyzedPastWeekCO2] = useState<number>(0);

  const handleGetPersonalizedTips = () => {
    setIsGeneratingTips(true);
    setPersonalizedTips(null);

    setTimeout(() => {
      // 1. Gather last 7 days of activities
      const now = new Date();
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(now.getDate() - 7);

      const pastWeekItems = activities.filter(item => {
        const itemDate = new Date(item.date);
        return itemDate >= sevenDaysAgo && itemDate <= now;
      });

      // 2. Sum up emissions per category
      let transportSum = 0;
      let foodSum = 0;
      let energySum = 0;

      pastWeekItems.forEach(item => {
        if (item.category === 'transport') {
          transportSum += item.co2;
        } else if (item.category === 'food') {
          foodSum += item.co2;
        } else if (item.category === 'utilities') {
          energySum += item.co2;
        }
      });

      // Find top emission category
      let topCategory: 'transport' | 'food' | 'energy' = 'transport';
      let maxVal = transportSum;
      let displayCategoryName = 'Transport';

      if (foodSum > maxVal) {
        maxVal = foodSum;
        topCategory = 'food';
        displayCategoryName = 'Diet (Food)';
      }
      if (energySum > maxVal) {
        maxVal = energySum;
        topCategory = 'energy';
        displayCategoryName = 'Utilities (Energy)';
      }

      // If no activities recorded in the last 7 days, check all-time. If still 0, default to transport.
      if (maxVal === 0) {
        let allTimeTransport = 0;
        let allTimeFood = 0;
        let allTimeEnergy = 0;

        activities.forEach(item => {
          if (item.category === 'transport') allTimeTransport += item.co2;
          else if (item.category === 'food') allTimeFood += item.co2;
          else if (item.category === 'utilities') allTimeEnergy += item.co2;
        });

        let allTimeMax = allTimeTransport;
        let allTimeTop: 'transport' | 'food' | 'energy' = 'transport';
        let allTimeDisplayName = 'Transport';

        if (allTimeFood > allTimeMax) {
          allTimeMax = allTimeFood;
          allTimeTop = 'food';
          allTimeDisplayName = 'Diet (Food)';
        }
        if (allTimeEnergy > allTimeMax) {
          allTimeMax = allTimeEnergy;
          allTimeTop = 'energy';
          allTimeDisplayName = 'Utilities (Energy)';
        }

        if (allTimeMax > 0) {
          topCategory = allTimeTop;
          displayCategoryName = allTimeDisplayName;
          maxVal = allTimeMax;
        } else {
          // Absolute fallback default
          topCategory = 'transport';
          displayCategoryName = 'Transport (No logs yet)';
          maxVal = 0;
        }
      }

      setAnalyzedCategory(displayCategoryName);
      setAnalyzedPastWeekCO2(Number(maxVal.toFixed(1)));

      // 3. Extract dynamic statistics from the current selected period / history
      const activeRangeItems = pastWeekItems.length > 0 ? pastWeekItems : (activities.length > 0 ? activities : []);
      
      let loggedCarKm = 0;
      let loggedMetroKm = 0;
      let loggedMeatMeals = 0;
      let loggedVegMeals = 0;
      let loggedElectricityKwh = 0;
      let loggedLpgCylinders = 0;

      activeRangeItems.forEach(item => {
        const itemType = (item.type || '').toLowerCase();
        if (item.category === 'transport') {
          if (itemType.includes('car')) {
            loggedCarKm += item.amount;
          } else if (itemType.includes('metro') || itemType.includes('bus')) {
            loggedMetroKm += item.amount;
          }
        } else if (item.category === 'food') {
          if (itemType.includes('meat')) {
            loggedMeatMeals += item.amount;
          } else if (itemType.includes('vegetarian') || itemType.includes('veg')) {
            loggedVegMeals += item.amount;
          }
        } else if (item.category === 'utilities') {
          if (itemType.includes('electricity')) {
            loggedElectricityKwh += item.amount;
          } else if (itemType.includes('lpg') || itemType.includes('cylinder')) {
            loggedLpgCylinders += item.amount;
          }
        }
      });

      let tipsList: Array<{
        title: string;
        saving: number;
        difficulty: 'Easy' | 'Medium' | 'Hard';
        desc: string;
        icon: string;
      }> = [];

      if (topCategory === 'transport') {
        const activeCarSaving = loggedCarKm > 0 
          ? Math.round(loggedCarKm * 4 * FACTORS.car * 0.45) 
          : 55;
        const activeCycleSaving = loggedCarKm > 0 
          ? Math.round(loggedCarKm * 4 * FACTORS.car * 0.20) 
          : 30;
        const poolSaving = loggedCarKm > 0
          ? Math.round(loggedCarKm * 4 * FACTORS.car * 0.33)
          : 45;

        tipsList = [
          {
            title: loggedCarKm > 0 ? "Shift Private Km to Metro" : "Commuted by Metro / Bus",
            saving: activeCarSaving || 45,
            difficulty: "Easy",
            desc: loggedCarKm > 0 
              ? `You registered ${loggedCarKm} km of private car travel. Converting 45% of that monthly habit to public transit saves ${activeCarSaving} kg CO₂ and bypasses heavy traffic.` 
              : "Swap just 2 private drives this week for rapid bus or clean metro transit. Reduces traffic drag and scales down urban congestion.",
            icon: "🚇"
          },
          {
            title: "Active Green Cycling",
            saving: activeCycleSaving || 30,
            difficulty: "Hard",
            desc: loggedCarKm > 0
              ? `Instead of short car trips (under 3km) from your ${loggedCarKm} km log, use a bicycle. This eliminates cold-start emissions and saves around ${activeCycleSaving} kg CO₂/mo.`
              : "Keep short grocery runs under 3 kilometers purely muscle-powered. Excellent cardiovascular habit emitting exactly zero greenhouse gas.",
            icon: "🚲"
          },
          {
            title: "Collaborative Carpooling",
            saving: poolSaving || 40,
            difficulty: "Medium",
            desc: loggedCarKm > 0
              ? `Based on your ${loggedCarKm} km log, coordinating rides with just one nearby colleague reduces your monthly driving impact by ${poolSaving} kg CO₂.`
              : "Share empty car seats on routine routes! Inviting a neighbor or colleague to travel together reduces ambient exhaust footprints.",
            icon: "🚗"
          }
        ];
      } else if (topCategory === 'food') {
        const meatSwapSaving = loggedMeatMeals > 0 
          ? Math.round(loggedMeatMeals * 4 * (FACTORS.meat - FACTORS.veg)) 
          : 44;
        const wasteSaving = (loggedMeatMeals + loggedVegMeals) > 0
          ? Math.round((loggedMeatMeals + loggedVegMeals) * 1.5)
          : 18;

        tipsList = [
          {
            title: loggedMeatMeals > 0 ? `Substitute Your ${loggedMeatMeals} Meat Meals` : "Substitute Heavy Meat Meals",
            saving: meatSwapSaving || 44,
            difficulty: "Medium",
            desc: loggedMeatMeals > 0
              ? `You logged ${loggedMeatMeals} meat meals. Swapping these specific meals for organic vegetarian dishes each week cuts down dietary emissions by ${meatSwapSaving} kg CO₂/mo.`
              : "Setting up a 'Meatless Monday' or replacing high-intensive cattle dairy and beef meals with fiber grain alternatives triggers massive organic savings.",
            icon: "🥩"
          },
          {
            title: "Zero-Waste Organic Portioning",
            saving: wasteSaving || 20,
            difficulty: "Easy",
            desc: (loggedMeatMeals + loggedVegMeals) > 0
              ? `With ${loggedMeatMeals + loggedVegMeals} meals logged, meticulous prep planning of portions to eliminate leftovers decaying in garbage bins saves ${wasteSaving} kg CO₂/mo.`
              : "Up to 30% of standard purchased groceries are discarded. Decomposing organic matter in landfills emits harmful greenhouse gases like methane.",
            icon: "🍎"
          },
          {
            title: "Prioritize Regional Groceries",
            saving: 25,
            difficulty: "Easy",
            desc: "Diverting your ingredient lists to certified local farmers markets eliminates intense cold-chain shipping logistics overheads.",
            icon: "🥦"
          }
        ];
      } else { // energy
        const acSaving = loggedElectricityKwh > 0
          ? Math.round(loggedElectricityKwh * 4 * FACTORS.electricity * 0.12)
          : 35;
        const ledSaving = loggedElectricityKwh > 0
          ? Math.round(loggedElectricityKwh * 4 * FACTORS.electricity * 0.08)
          : 15;
        const lpgSaving = loggedLpgCylinders > 0
          ? Math.round(loggedLpgCylinders * FACTORS.lpg * 0.2)
          : 25;

        tipsList = [
          {
            title: "AC Eco-Temperature Target",
            saving: acSaving || 35,
            difficulty: "Easy",
            desc: loggedElectricityKwh > 0
              ? `You registered ${loggedElectricityKwh} kWh of power. Setting thermostat cooling limits to 24°C saves around 12% on bills, preventing ${acSaving} kg CO₂/mo.`
              : "Increase your central thermostat setting to 24°C or higher. Each degree warmer minimizes continuous active compressor cycle draw by 6%.",
            icon: "🌡️"
          },
          {
            title: "Swap Bulbs for LED Arrays",
            saving: ledSaving || 15,
            difficulty: "Easy",
            desc: loggedElectricityKwh > 0
              ? `Drawing on your substantial ${loggedElectricityKwh} kWh usage history, replacing older bulbs with smart LED elements cuts electricity draw up to ${ledSaving} kg CO₂/mo.`
              : "Smart luminescent LEDs draw 75% less raw current than legacy halogen units and operate substantially cooler.",
            icon: "💡"
          },
          {
            title: loggedLpgCylinders > 0 ? "Induction & Thermal Cooking Save" : "Clean Solar Chargers & Offsets",
            saving: loggedLpgCylinders > 0 ? lpgSaving : 80,
            difficulty: loggedLpgCylinders > 0 ? "Easy" : "Hard",
            desc: loggedLpgCylinders > 0
              ? `With ${loggedLpgCylinders} cylinder(s) tracked, covering pots tightly with metal lids and cooking on energy-conscious induction plates saves ${lpgSaving} kg LPG carbon.`
              : "Mounting small balcony-sized solar panel modules or off-grid solar USB power banks offsets desktop battery loads sustainably.",
            icon: loggedLpgCylinders > 0 ? "🍳" : "☀️"
          }
        ];
      }

      setPersonalizedTips(tipsList);
      setIsGeneratingTips(false);
      showToast("Personalized AI Insights generated successfully!", "success");
    }, 850);
  };

  // Initialize date on load
  useEffect(() => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    setActivityDate(`${yyyy}-${mm}-${dd}`);

    // Load LocalStorage items scoped per user UID
    const stored = localStorage.getItem(`ecotrack_activities_${currentUser.uid}`);
    if (stored) {
      try {
        setActivities(JSON.parse(stored));
      } catch (err) {
        console.error("Error parsing stored user activities: ", err);
        setActivities([]);
      }
    }

    const savedTarget = localStorage.getItem(`ecotrack_target_${currentUser.uid}`);
    if (savedTarget) {
      const val = parseFloat(savedTarget);
      if (val > 0) {
        setCustomMonthlyTarget(val);
        setTempTargetInput(savedTarget);
      }
    }
  }, [currentUser.uid]);

  // Sync state modifications back to user's localstorage
  const saveActivities = (updatedList: ActivityItem[]) => {
    setActivities(updatedList);
    localStorage.setItem(`ecotrack_activities_${currentUser.uid}`, JSON.stringify(updatedList));
  };

  // Switch dynamic form counter
  const adjustCounterValue = (field: 'meat' | 'veg' | 'lpg', delta: number) => {
    if (field === 'meat') {
      setInputMeat(prev => Math.max(0, prev + delta));
    } else if (field === 'veg') {
      setInputVeg(prev => Math.max(0, prev + delta));
    } else if (field === 'lpg') {
      setInputLpg(prev => Math.max(0, prev + delta));
    }
  };

  // Submit Logger form handler
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!activityDate) {
      showToast("Please pick a valid date.", "danger");
      return;
    }

    if (isFutureDate(activityDate)) {
      showToast("Cannot log activities for future dates.", "danger");
      return;
    }

    const carVal = parseFloat(inputCar) || 0;
    const metroVal = parseFloat(inputMetro) || 0;
    const meatVal = inputMeat;
    const vegVal = inputVeg;
    const elecVal = parseFloat(inputElectricity) || 0;
    const lpgVal = inputLpg;

    if (carVal < 0 || metroVal < 0 || elecVal < 0) {
      showToast("Sub-zero values are not allowed.", "danger");
      return;
    }

    // Limit check validations to safeguard data logic
    const carCheck = validateLimit('car', carVal);
    if (!carCheck.valid) {
      showToast(`Car travel exceeds logical capacity limit of ${carCheck.max} km/day.`, "danger");
      return;
    }

    const metroCheck = validateLimit('metro', metroVal);
    if (!metroCheck.valid) {
      showToast(`Metro/Bus travel exceeds logical capacity limit of ${metroCheck.max} km/day.`, "danger");
      return;
    }

    const meatCheck = validateLimit('meat', meatVal);
    if (!meatCheck.valid) {
      showToast(`Meat meals count exceeds daily boundary limit (${meatCheck.max} meals).`, "danger");
      return;
    }

    const vegCheck = validateLimit('veg', vegVal);
    if (!vegCheck.valid) {
      showToast(`Vegetarian meals count exceeds daily boundary limit (${vegCheck.max} meals).`, "danger");
      return;
    }

    const elecCheck = validateLimit('electricity', elecVal);
    if (!elecCheck.valid) {
      showToast(`Electricity consumption exceeds logical limit of ${elecCheck.max} kWh/day.`, "danger");
      return;
    }

    const lpgCheck = validateLimit('lpg', lpgVal);
    if (!lpgCheck.valid) {
      showToast(`LPG refill cylinder count exceeds limit (${lpgCheck.max}/day).`, "danger");
      return;
    }

    if (
      carVal === 0 &&
      metroVal === 0 &&
      meatVal === 0 &&
      vegVal === 0 &&
      elecVal === 0 &&
      lpgVal === 0
    ) {
      showToast("Please enter at least one activity value.", "info");
      return;
    }

    const timestamp = Date.now();
    const newItems: ActivityItem[] = [];

    // Transport Tab logs
    if (carVal > 0) {
      newItems.push({
        id: `car-${timestamp}`,
        date: activityDate,
        category: 'transport',
        type: 'Car Travel',
        amount: carVal,
        unit: 'km',
        co2: Number((carVal * FACTORS.car).toFixed(2))
      });
    }
    if (metroVal > 0) {
      newItems.push({
        id: `metro-${timestamp}`,
        date: activityDate,
        category: 'transport',
        type: 'Metro / Bus Travel',
        amount: metroVal,
        unit: 'km',
        co2: Number((metroVal * FACTORS.metro).toFixed(2))
      });
    }

    // Diet Tab logs
    if (meatVal > 0) {
      newItems.push({
        id: `meat-${timestamp}`,
        date: activityDate,
        category: 'food',
        type: 'Meat Meal',
        amount: meatVal,
        unit: meatVal === 1 ? 'meal' : 'meals',
        co2: Number((meatVal * FACTORS.meat).toFixed(2))
      });
    }
    if (vegVal > 0) {
      newItems.push({
        id: `veg-${timestamp}`,
        date: activityDate,
        category: 'food',
        type: 'Vegetarian Meal',
        amount: vegVal,
        unit: vegVal === 1 ? 'meal' : 'meals',
        co2: Number((vegVal * FACTORS.veg).toFixed(2))
      });
    }

    // Utilities Tab logs
    if (elecVal > 0) {
      newItems.push({
        id: `elec-${timestamp}`,
        date: activityDate,
        category: 'utilities',
        type: 'Electricity Usage',
        amount: elecVal,
        unit: 'kWh',
        co2: Number((elecVal * FACTORS.electricity).toFixed(2))
      });
    }
    if (lpgVal > 0) {
      newItems.push({
        id: `lpg-${timestamp}`,
        date: activityDate,
        category: 'utilities',
        type: 'LPG Cylinder Usage',
        amount: lpgVal,
        unit: lpgVal === 1 ? 'cylinder' : 'cylinders',
        co2: Number((lpgVal * FACTORS.lpg).toFixed(2))
      });
    }

    // Add elements to list, sorted primary by descending date
    const updatedList = [...newItems, ...activities].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    saveActivities(updatedList);
    showToast(`Logged ${newItems.length} activity item(s) successfully!`, "success");
    
    // Reset specific states
    setInputCar('');
    setInputMetro('');
    setInputMeat(0);
    setInputVeg(0);
    setInputElectricity('');
    setInputLpg(0);
  };

  // Delete individual logged item
  const deleteActivityItem = (id: string, name: string) => {
    const updated = activities.filter(activity => activity.id !== id);
    saveActivities(updated);
    showToast(`Removed entry: "${name}".`, "info");
  };

  // Clear all list
  const clearAllActivities = () => {
    if (window.confirm("Are you absolutely sure you want to clear your entire EcoTrack history? This cannot be undone.")) {
      saveActivities([]);
      showToast("All activities cleared successfully.", "danger");
    }
  };

  // Export footprint logged data to raw universal JSON format
  const handleExportData = () => {
    if (activities.length === 0) {
      showToast("No activity footprint data logged yet to export.", "info");
      return;
    }
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(activities, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `ecotrack_footprint_data_${currentUser.uid}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast("Footprint history exported successfully!", "success");
    } catch (err) {
      console.error("Export data processing failed: ", err);
      showToast("Failed to compile export data file.", "danger");
    }
  };

  // Memoized current month aggregates calculation for high performance render lifecycle
  const { monthlyTotal, breakdown } = React.useMemo(() => {
    return calculateMonthlyAggregates(activities);
  }, [activities]);

  // Target comparison metrics based on customizable user carbon target
  const { pctDiff, comparisonDirection, comparisonClass } = React.useMemo(() => {
    let diff = 0;
    let direction = 'equal';
    let cls = 'text-white/80';

    if (monthlyTotal < customMonthlyTarget) {
      diff = Math.round(((customMonthlyTarget - monthlyTotal) / customMonthlyTarget) * 100);
      direction = 'below target';
      cls = 'text-[#4ade80]'; // Green tint
    } else if (monthlyTotal > customMonthlyTarget) {
      diff = Math.round(((monthlyTotal - customMonthlyTarget) / customMonthlyTarget) * 100);
      direction = 'above target';
      cls = 'text-[#f87171]'; // Red tint
    }

    return { pctDiff: diff, comparisonDirection: direction, comparisonClass: cls };
  }, [monthlyTotal, customMonthlyTarget]);

  // Calculate dynamic Eco Score scaled to custom target bounds
  const ecoScore = React.useMemo(() => {
    const divisor = Math.max(1, customMonthlyTarget / 50);
    return Math.max(0, Math.min(100, Math.round(100 - (monthlyTotal / divisor))));
  }, [monthlyTotal, customMonthlyTarget]);

  // Score description, colors
  let ratingLabel = 'Perfect';
  let ratingColor = 'text-[#4ade80]';
  let ringStroke = '#4ade80';

  if (ecoScore >= 85) {
    ratingLabel = 'Eco Champion';
    ratingColor = 'text-[#4ade80]';
    ringStroke = '#4ade80';
  } else if (ecoScore >= 70) {
    ratingLabel = 'Eco Friendly';
    ratingColor = 'text-[#4caf50]';
    ringStroke = '#4caf50';
  } else if (ecoScore >= 50) {
    ratingLabel = 'Moderate Carbon';
    ratingColor = 'text-[#facc15]';
    ringStroke = '#facc15';
  } else if (ecoScore >= 30) {
    ratingLabel = 'High Emissions';
    ratingColor = 'text-[#f87171]';
    ringStroke = '#f87171';
  } else {
    ratingLabel = 'Eco Critical Alert';
    ratingColor = 'text-[#f87171] font-bold';
    ringStroke = '#ef4444';
  }

  // Circumference logic for SVG ring
  const circleRadius = 34;
  const circumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circumference - (ecoScore / 100) * circumference;

  // Custom Chart mapping
  const totalCategoryEmissions = breakdown.transport + breakdown.food + breakdown.utilities;
  const chartData = [
    { name: "Transport", value: breakdown.transport, color: '#22c55e' },
    { name: "Diet", value: breakdown.food, color: '#3b82f6' },
    { name: "Utilities", value: breakdown.utilities, color: '#a855f7' }
  ].filter(i => i.value > 0);

  // Generate last 7 days of daily emissions dataset
  const last7DaysData = React.useMemo(() => {
    const data = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const dateString = `${yyyy}-${mm}-${dd}`;
      
      const displayLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      
      const dayEmissions = activities
        .filter(item => item.date === dateString)
        .reduce((sum, item) => sum + item.co2, 0);
        
      data.push({
        date: dateString,
        label: displayLabel,
        co2: Number(dayEmissions.toFixed(1))
      });
    }
    return data;
  }, [activities]);

  // Optimized Personalized Advice algorithm
  const adviceTips = React.useMemo<EcoTip[]>(() => {
    const categories = [
      { name: 'transport', score: breakdown.transport },
      { name: 'food', score: breakdown.food },
      { name: 'utilities', score: breakdown.utilities }
    ];
    categories.sort((a, b) => b.score - a.score);
    const highestCategory = (categories[0].score > 0) ? categories[0].name : 'none';

    if (highestCategory === 'transport') {
      return [
        {
          title: 'Optimize Car Commuting',
          icon: '🚗',
          desc: 'Combine separate errands into a single efficient trip or try carpooling to reduce overall vehicle mileage.'
        },
        {
          title: 'Increase Eco-Driving',
          icon: '🌱',
          desc: 'Avoid aggressive braking or high acceleration. Proper tire pressure can also boost efficiency by up to 15%.'
        },
        {
          title: 'Alternative Short Transit',
          icon: '🚲',
          desc: 'For small trips around 2 kilometers, consider walking or riding a bicycle. It is zero carbon and keeps you active.'
        }
      ];
    } else if (highestCategory === 'food') {
      return [
        {
          title: 'Substitute Beef/Meat Meals',
          icon: '🥩',
          desc: 'Replacing just one heavy meat meal with vegetarian grains can prevent up to 2.2 kg of CO2 release per plate.'
        },
        {
          title: 'Prioritize Local Produce',
          icon: '🥗',
          desc: 'Buying fresh, locally harvested ingredients cuts back food transit mileage and dynamic packaging cooling cycles.'
        },
        {
          title: 'Manage Organic Scrap composting',
          icon: '🍂',
          desc: 'Decaying food waste in flat plastic bags releases toxic methane. Plan portion sizes and try kitchen composting.'
        }
      ];
    } else if (highestCategory === 'utilities') {
      return [
        {
          title: 'AC Room Temperature Guard',
          icon: '🌡️',
          desc: 'Adjust air conditions to 24°C or above. Every single degree warmer prevents roughly 6% extra overhead billing power.'
        },
        {
          title: 'Optimize Appliance Loads',
          icon: '🔌',
          desc: 'Only operate dishwashers and wash systems with full laundry loads, and avoid high water heat cycles.'
        },
        {
          title: 'Cook with Tight Lids',
          icon: '🍳',
          desc: 'Covering cookware pans speeds up thermal boiling, conserving direct heat energy and cylinder gas fuel.'
        }
      ];
    } else {
      return [
        {
          title: 'Sever Standby Phantom Power',
          icon: '⚡',
          desc: 'Unplug high voltage chargers and TV boxes when sleeping. Phantom loads occupy up to 10% of standard household power.'
        },
        {
          title: 'Choose Commute Alternatives',
          icon: '🚇',
          desc: 'Riding trains or buses rather than driving can decrease individual transit carbon emissions by over 80% per kilometer.'
        },
        {
          title: 'Integrate Weekly Plant Meals',
          icon: '🌱',
          desc: 'Adopting a pure vegan diet only once or twice a week limits cumulative environmental demands dramatically.'
        }
      ];
    }
  }, [breakdown]);

  // Filter local activities dynamically
  const filteredActivities = activities.filter(activity => {
    if (currentFilter === 'all') return true;
    if (currentFilter === 'transport') return activity.category === 'transport';
    if (currentFilter === 'food') return activity.category === 'food';
    if (currentFilter === 'utilities') return activity.category === 'utilities';
    return true;
  });

  return (
    <div className="flex flex-col gap-6 animate-fade-in" id="dashboardView">
      
      {/* Overview stats cards section */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Footprint Monthly summary */}
        <div className="bg-[#111827] border border-[#374151] rounded-xl p-4 shadow-md relative overflow-hidden hover:border-[#22c55e]/30 transition duration-200 flex flex-col justify-between min-h-[120px]">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-[10px] font-mono tracking-wider text-[#9ca3af] uppercase font-bold">// MONTHLY_FOOTPRINT</h3>
              <button
                type="button"
                onClick={() => {
                  setShowTargetSettings(!showTargetSettings);
                }}
                className="text-gray-400 hover:text-emerald-400 p-1 rounded hover:bg-slate-800 transition cursor-pointer"
                title="Change monthly CO2 target budget"
                aria-label="Change monthly carbon budget target"
              >
                <Settings size={12} />
              </button>
            </div>
            
            {showTargetSettings ? (
              <div className="mt-2 p-2 bg-[#0c101a] border border-[#1f2937] rounded-lg">
                <label htmlFor="temp-target-input" className="block text-[9px] font-mono text-gray-400 mb-1">SET PERSONAL TARGET (KG):</label>
                <div className="flex gap-1.5">
                  <input
                    id="temp-target-input"
                    type="number"
                    min="1"
                    max="10000"
                    value={tempTargetInput}
                    onChange={(e) => setTempTargetInput(e.target.value)}
                    className="flex-1 bg-[#111827] border border-[#374151] rounded px-1.5 py-0.5 text-[11px] font-mono text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const value = parseFloat(tempTargetInput);
                      if (isNaN(value) || value <= 0) {
                        showToast("Please enter a valid target budget (> 0).", "danger");
                        return;
                      }
                      setCustomMonthlyTarget(value);
                      localStorage.setItem(`ecotrack_target_${currentUser.uid}`, value.toString());
                      setShowTargetSettings(false);
                      showToast(`Personal budget target set to ${value} kg CO₂/mo successfully!`, "success");
                    }}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[9px] font-bold px-2 py-0.5 rounded transition cursor-pointer"
                  >
                    SAVE
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-baseline mt-2 gap-1.5">
                <span className="text-3xl font-extrabold text-[#f9fafb] tracking-tight">{monthlyTotal.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
                <span className="text-xs font-mono text-[#9ca3af]">kg CO₂</span>
              </div>
            )}
          </div>
          <div className="text-[10px] font-mono text-[#22c55e] mt-2 flex items-center justify-between">
            <span>Target: {customMonthlyTarget.toLocaleString('en-US', { maximumFractionDigits: 1 })} kg</span>
            <span className="text-[#9ca3af] opacity-50">stable_reg</span>
          </div>
        </div>

        {/* Indian average comparison details */}
        <div className="bg-[#111827] border border-[#374151] rounded-xl p-4 shadow-md relative overflow-hidden hover:border-[#22c55e]/30 transition duration-200 flex flex-col justify-between min-h-[120px]">
          <div>
            <h3 className="text-[10px] font-mono tracking-wider text-[#9ca3af] uppercase font-bold">// REGIONAL_COMPARATIVE</h3>
            <div className="flex items-baseline mt-2 gap-1.5">
              <span className={`text-3xl font-extrabold tracking-tight ${pctDiff > 0 ? 'text-rose-400' : 'text-[#22c55e]'}`}>
                {pctDiff}%
              </span>
              <span className={`text-xs font-mono font-bold uppercase ${pctDiff > 0 ? 'text-rose-400' : 'text-[#22c55e]'}`}>
                {comparisonDirection}
              </span>
            </div>
          </div>
          <div className="text-[10px] font-mono text-[#9ca3af] mt-2">
            Indian standard: 375 kg/mo (4.5t/yr)
          </div>
        </div>

        {/* Interactive eco score and circle */}
        <div className="bg-[#111827] border border-[#374151] rounded-xl p-4 shadow-md relative overflow-hidden hover:border-[#22c55e]/30 transition duration-200 flex items-center justify-between min-h-[120px]">
          <div className="flex flex-col justify-between h-full">
            <div>
              <h3 className="text-[10px] font-mono tracking-wider text-[#9ca3af] uppercase font-bold">// ECO_EFFICIENCY_INDEX</h3>
              <div className="flex items-baseline mt-1.5 gap-1">
                <span className="text-3xl font-extrabold text-[#f9fafb] tracking-tight">{ecoScore}</span>
                <span className="text-xs font-mono text-[#9ca3af]">/100</span>
              </div>
            </div>
            <div className={`text-[10px] mt-2 font-bold font-mono ${ratingColor.replace('text-', 'text-branch-')}`}>
              STATUS: {ratingLabel.toUpperCase()}
            </div>
          </div>

          <div className="relative flex items-center justify-center w-14 h-14">
            <svg className="w-full h-full -rotate-90">
              {/* Outer track */}
              <circle
                cx="28"
                cy="28"
                r="24"
                className="stroke-[#374151] fill-none"
                strokeWidth="4"
              />
              {/* Inner animated filling */}
              <circle
                cx="28"
                cy="28"
                r="24"
                className="fill-none"
                stroke={ringStroke === "#10b981" || ringStroke === "#2e7d32" || ringStroke === "#4caf50" ? "#22c55e" : ringStroke === "#ef4444" || ringStroke === "#ef4444" ? "#f87171" : "#3b82f6"}
                strokeWidth="4"
                strokeDasharray={2 * Math.PI * 24}
                strokeDashoffset={(2 * Math.PI * 24) * (1 - ecoScore / 100)}
                strokeLinecap="round"
                style={{ transition: "stroke-dashoffset 0.8s ease-out" }}
              />
            </svg>
            <div className="absolute text-xs font-mono font-bold text-[#f9fafb]">{ecoScore}</div>
          </div>
        </div>

      </section>

      {/* Last 7 Days Daily Emissions Bar Chart */}
      <section className="bg-[#111827] border border-[#374151] rounded-xl p-5 shadow-md hover:border-[#22c55e]/30 transition duration-200" id="dailyEmissionsBarChart">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#374151] pb-3 mb-4">
          <div>
            <h2 className="text-xs font-bold text-white uppercase font-mono tracking-wider flex items-center gap-2">
              <span>//</span> Your last 7 days
            </h2>
            <p className="text-[10px] text-[#9ca3af] font-mono mt-0.5">
              Daily aggregates of logged footprint benchmarks
            </p>
          </div>
          <div className="flex gap-4 text-[9px] font-mono font-bold text-gray-400">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-[#22c55e] rounded-sm"></span>
              <span>&lt; 5kg</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-[#f97316] rounded-sm"></span>
              <span>5 - 10kg</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-[#ef4444] rounded-sm"></span>
              <span>&gt; 10kg</span>
            </div>
          </div>
        </div>

        <div className="h-[300px] w-full" id="dailyEmissionsBarChartContainer">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={last7DaysData}
              margin={{ top: 10, right: 10, left: -25, bottom: 5 }}
            >
              <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" vertical={false} />
              <XAxis 
                dataKey="label" 
                stroke="#6b7280" 
                fontSize={10} 
                fontFamily="monospace" 
                tickLine={false} 
                axisLine={false}
              />
              <YAxis 
                stroke="#6b7280" 
                fontSize={10} 
                fontFamily="monospace" 
                tickLine={false} 
                axisLine={false}
                allowDecimals={true}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0a0e17",
                  borderRadius: "8px",
                  border: "1px solid #374151",
                  color: "#f9fafb"
                }}
                itemStyle={{ color: "#f9fafb", fontSize: "10px", fontWeight: "600", fontFamily: "monospace" }}
                labelStyle={{ color: "#9ca3af", fontSize: "10px", fontFamily: "monospace", marginBottom: "4px" }}
                formatter={(value) => [`${value} kg CO₂`]}
              />
              <Bar dataKey="co2" radius={[4, 4, 0, 0]}>
                {last7DaysData.map((entry, index) => {
                  let barColor = "#22c55e"; // Below 5kg = green
                  if (entry.co2 > 10) {
                    barColor = "#ef4444"; // Above 10kg = red
                  } else if (entry.co2 >= 5) {
                    barColor = "#f97316"; // 5 - 10kg = orange
                  }
                  return <Cell key={`cell-${index}`} fill={barColor} id={`bar-cell-${index}`} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Main Grid: Data Logger & Visualization Column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Left Hand: Logger Card */}
        <section className="bg-[#111827] border border-[#374151] rounded-xl p-4.5 shadow-md hover:border-[#22c55e]/30 transition duration-200 lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="flex flex-row items-center justify-between border-b border-[#374151] pb-3 gap-3">
              <h2 className="text-sm font-bold text-white uppercase font-mono tracking-wider flex items-center gap-2">
                <span>//</span> DATA_INGRESS
              </h2>
              
              <div className="flex items-center gap-1.5 bg-[#0a0e17] px-2.5 py-1 rounded border border-[#374151]">
                <label htmlFor="activity-date" className="sr-only">Activity Footprint Date</label>
                <input
                  id="activity-date"
                  type="date"
                  required
                  value={activityDate}
                  onChange={(e) => setActivityDate(e.target.value)}
                  className="bg-transparent text-[10px] text-[#f9fafb] outline-none border-none cursor-pointer font-mono font-bold"
                  aria-label="Activity logging date selection"
                />
              </div>
            </div>

            {/* Dynamic tabs headers */}
            <div className="flex bg-[#0a0e17] border border-[#374151] p-1 rounded my-4 gap-1 text-xs font-mono font-bold">
              <button
                type="button"
                className={`flex-1 py-1.5 rounded transition-all duration-200 cursor-pointer flex items-center justify-center gap-1 ${
                  activeTab === 'transport'
                    ? "bg-[#22c55e] text-[#0a0e17] shadow-sm"
                    : "text-[#9ca3af] hover:text-white"
                }`}
                onClick={() => setActiveTab('transport')}
              >
                🚗 TRANSPORT
              </button>
              <button
                type="button"
                className={`flex-1 py-1.5 rounded transition-all duration-200 cursor-pointer flex items-center justify-center gap-1 ${
                  activeTab === 'diet'
                    ? "bg-[#22c55e] text-[#0a0e17] shadow-sm"
                    : "text-[#9ca3af] hover:text-white"
                }`}
                onClick={() => setActiveTab('diet')}
              >
                🥗 DIET
              </button>
              <button
                type="button"
                className={`flex-1 py-1.5 rounded transition-all duration-200 cursor-pointer flex items-center justify-center gap-1 ${
                  activeTab === 'utilities'
                    ? "bg-[#22c55e] text-[#0a0e17] shadow-sm"
                    : "text-[#9ca3af] hover:text-white"
                }`}
                onClick={() => setActiveTab('utilities')}
              >
                ⚡ UTILITIES
              </button>
            </div>

            {/* Configured category options */}
            <form onSubmit={handleFormSubmit} className="space-y-3.5">
              
              {/* Transport Panel */}
              {activeTab === 'transport' && (
                <div className="space-y-2.5">
                  <div className="bg-[#0a0e17] border border-[#374151] rounded p-3 flex items-center justify-between hover:border-[#22c55e]/30 transition">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-[#111827] text-sm flex items-center justify-center font-mono border border-[#374151]">🚗</div>
                      <div>
                        <h4 className="text-xs font-bold text-white font-mono">Car Travel</h4>
                        <span className="text-[10px] text-[#9ca3af] font-mono">Gasoline or Diesel SUV/Sedan</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 bg-[#111827] border border-[#374151] px-2.5 py-1 rounded max-w-[110px]">
                      <input
                        id="input-car"
                        type="number"
                        placeholder="0"
                        min="0"
                        step="any"
                        value={inputCar}
                        onChange={(e) => setInputCar(e.target.value)}
                        className="w-full bg-transparent border-none text-right text-white text-xs outline-none font-semibold font-mono"
                        aria-label="Car travel in kilometers"
                      />
                      <span className="text-[10px] text-[#9ca3af] font-mono">km</span>
                    </div>
                  </div>

                  <div className="bg-[#0a0e17] border border-[#374151] rounded p-3 flex items-center justify-between hover:border-[#22c55e]/30 transition">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-[#111827] text-sm flex items-center justify-center font-mono border border-[#374151]">🚇</div>
                      <div>
                        <h4 className="text-xs font-bold text-white font-mono">Metro / Bus</h4>
                        <span className="text-[10px] text-[#9ca3af] font-mono">Public transit, subway or rail</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 bg-[#111827] border border-[#374151] px-2.5 py-1 rounded max-w-[110px]">
                      <input
                        id="input-metro"
                        type="number"
                        placeholder="0"
                        min="0"
                        step="any"
                        value={inputMetro}
                        onChange={(e) => setInputMetro(e.target.value)}
                        className="w-full bg-transparent border-none text-right text-white text-xs outline-none font-semibold font-mono"
                        aria-label="Metro or bus travel in kilometers"
                      />
                      <span className="text-[10px] text-[#9ca3af] font-mono">km</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Diet Panel */}
              {activeTab === 'diet' && (
                <div className="space-y-2.5 animate-fade-in">
                  <div className="bg-[#0a0e17] border border-[#374151] rounded p-3 flex items-center justify-between hover:border-[#22c55e]/30 transition">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-[#111827] text-sm flex items-center justify-center font-mono border border-[#374151]">🥩</div>
                      <div>
                        <h4 className="text-xs font-bold text-white font-mono">Meat Meal</h4>
                        <span className="text-[10px] text-[#9ca3af] font-mono">Beef, pork, poultry or seafood</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 bg-[#111827] border border-[#374151] rounded overflow-hidden">
                      <button
                        type="button"
                        onClick={() => adjustCounterValue('meat', -1)}
                        className="px-2.5 py-1 text-[#9ca3af] hover:text-white hover:bg-white/5 transition"
                        aria-label="Decrease meat meals"
                      >
                        <Minus size={11} />
                      </button>
                      <span className="w-8 text-center text-xs font-mono font-bold text-white bg-[#0a0e17]/50 py-1">{inputMeat}</span>
                      <button
                        type="button"
                        onClick={() => adjustCounterValue('meat', 1)}
                        className="px-2.5 py-1 text-[#9ca3af] hover:text-white hover:bg-white/5 transition"
                        aria-label="Increase meat meals"
                      >
                        <Plus size={11} />
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#0a0e17] border border-[#374151] rounded p-3 flex items-center justify-between hover:border-[#22c55e]/30 transition">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-[#111827] text-sm flex items-center justify-center font-mono border border-[#374151]">🥗</div>
                      <div>
                        <h4 className="text-xs font-bold text-white font-mono">Vegetarian Meal</h4>
                        <span className="text-[10px] text-[#9ca3af] font-mono">Grains, dairy, plant protein meals</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 bg-[#111827] border border-[#374151] rounded overflow-hidden">
                      <button
                        type="button"
                        onClick={() => adjustCounterValue('veg', -1)}
                        className="px-2.5 py-1 text-[#9ca3af] hover:text-white hover:bg-white/5 transition"
                        aria-label="Decrease vegetarian meals"
                      >
                        <Minus size={11} />
                      </button>
                      <span className="w-8 text-center text-xs font-mono font-bold text-white bg-[#0a0e17]/50 py-1">{inputVeg}</span>
                      <button
                        type="button"
                        onClick={() => adjustCounterValue('veg', 1)}
                        className="px-2.5 py-1 text-[#9ca3af] hover:text-white hover:bg-white/5 transition"
                        aria-label="Increase vegetarian meals"
                      >
                        <Plus size={11} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Utilities Panel */}
              {activeTab === 'utilities' && (
                <div className="space-y-2.5 animate-fade-in">
                  <div className="bg-[#0a0e17] border border-[#374151] rounded p-3 flex items-center justify-between hover:border-[#22c55e]/30 transition">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-[#111827] text-sm flex items-center justify-center font-mono border border-[#374151]">⚡</div>
                      <div>
                        <h4 className="text-xs font-bold text-white font-mono">Electricity</h4>
                        <span className="text-[10px] text-[#9ca3af] font-mono">Home power grids consumption index</span>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="input-electricity" className="sr-only">Electricity consumption</label>
                      <div className="flex items-center gap-2 bg-[#111827] border border-[#374151] px-2.5 py-1 rounded max-w-[110px]">
                        <input
                          id="input-electricity"
                          type="number"
                          placeholder="0"
                          min="0"
                          step="any"
                          value={inputElectricity}
                          onChange={(e) => setInputElectricity(e.target.value)}
                          className="w-full bg-transparent border-none text-right text-white text-xs outline-none font-semibold font-mono"
                          aria-label="Electricity consumption in kilowatt hours"
                        />
                        <span className="text-[10px] text-[#9ca3af] font-mono">kWh</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#0a0e17] border border-[#374151] rounded p-3 flex items-center justify-between hover:border-[#22c55e]/30 transition">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-[#111827] text-sm flex items-center justify-center font-mono border border-[#374151]">🔥</div>
                      <div>
                        <h4 className="text-xs font-bold text-white font-mono">LPG Cylinder</h4>
                        <span className="text-[10px] text-[#9ca3af] font-mono">Cooking canister refills and gas usage</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 bg-[#111827] border border-[#374151] rounded overflow-hidden">
                      <button
                        type="button"
                        onClick={() => adjustCounterValue('lpg', -1)}
                        className="px-2.5 py-1 text-[#9ca3af] hover:text-white hover:bg-white/5 transition"
                        aria-label="Decrease LPG cylinders"
                      >
                        <Minus size={11} />
                      </button>
                      <span className="w-8 text-center text-xs font-mono font-bold text-white bg-[#0a0e17]/50 py-1">{inputLpg}</span>
                      <button
                        type="button"
                        onClick={() => adjustCounterValue('lpg', 1)}
                        className="px-2.5 py-1 text-[#9ca3af] hover:text-white hover:bg-white/5 transition"
                        aria-label="Increase LPG cylinders"
                      >
                        <Plus size={11} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-[#22c55e] hover:bg-[#16a34a] text-[#0a0e17] py-2 px-4 rounded font-mono font-bold text-xs uppercase tracking-wider transition-all cursor-pointer mt-4 flex items-center justify-center gap-1.5 shadow-[0_0_10px_rgba(34,197,94,0.15)]"
              >
                LOG ACTIVITY LINK
              </button>

            </form>
          </div>
        </section>

        {/* Right Column Stack: Chart & Logs Column */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          
          {/* Donut Chart visualizer */}
          <section className="bg-[#111827] border border-[#374151] rounded-xl p-4.5 shadow-md hover:border-[#22c55e]/30 transition duration-200">
            <h2 className="text-xs font-bold text-white uppercase font-mono tracking-wider mb-3 pb-2 border-b border-[#374151] flex items-center gap-2">
              <span>//</span> CATEGORY_BREAKDOWN
            </h2>

            <div className="h-40 relative flex items-center justify-center">
              {totalCategoryEmissions === 0 ? (
                <div className="flex flex-col items-center justify-center text-center p-4">
                  <PieChart className="text-[#374151] w-6 h-6 mb-1.5" />
                  <p className="text-[10px] font-mono font-bold text-[#9ca3af]">NO METRICS REPORTED</p>
                  <span className="text-[9px] font-mono text-gray-500 mt-0.5 max-w-[200px]">Log activities in the panels to activate charts</span>
                </div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={65}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} stroke="#111827" strokeWidth={2} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0a0e17",
                          borderRadius: "4px",
                          border: "1px solid #374151",
                          color: "#f9fafb"
                        }}
                        itemStyle={{ color: "#f9fafb", fontSize: "10px", fontWeight: "600", fontFamily: "monospace" }}
                        formatter={(value) => [`${value} kg CO₂`]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  
                  {/* Absolute center details */}
                  <div className="absolute flex flex-col items-center justify-center text-center">
                    <span className="text-[8px] font-mono font-bold text-[#9ca3af] uppercase tracking-wider">TOTAL</span>
                    <span className="text-base font-extrabold text-[#f9fafb] font-mono">{totalCategoryEmissions.toFixed(1)}</span>
                    <span className="text-[9px] font-mono text-[#9ca3af]">kg</span>
                  </div>
                </>
              )}
            </div>

            {/* Custom chart legend */}
            {totalCategoryEmissions > 0 && (
              <div className="grid grid-cols-3 gap-1 border-t border-[#374151] pt-3 text-[10px] font-mono font-bold text-[#9ca3af]">
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-[#22c55e] rounded-sm"></span>
                  <span className="truncate">TRANS: {breakdown.transport}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-[#3b82f6] rounded-sm"></span>
                  <span className="truncate flex-1">DIET: {breakdown.food}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-[#a855f7] rounded-sm"></span>
                  <span className="truncate flex-1">UTIL: {breakdown.utilities}</span>
                </div>
              </div>
            )}

          </section>

          {/* Activity Logs history list */}
          <section className="bg-[#111827] border border-[#374151] rounded-xl p-4.5 shadow-md hover:border-[#22c55e]/30 transition duration-200 flex-1 flex flex-col min-h-[280px]">
            <div className="flex items-center justify-between border-b border-[#374151] pb-2 mb-3">
              <h2 className="text-xs font-bold text-white uppercase font-mono tracking-wider flex items-center gap-2">
                <span>//</span> ACTIVITY_HISTORY
              </h2>
              {activities.length > 0 && (
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={handleExportData}
                    className="text-[10px] font-mono uppercase text-emerald-400 hover:underline cursor-pointer flex items-center gap-1"
                    title="Download entire log history as a JSON file"
                    aria-label="Export footprint data to file"
                  >
                    <Download size={10} />
                    <span>[EXPORT]</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearAllActivities}
                    className="text-[10px] font-mono uppercase text-[#f87171] hover:underline cursor-pointer"
                    aria-label="Clear all carbon logs history"
                  >
                    [CLEAR ALL]
                  </button>
                </div>
              )}
            </div>

            {/* Filter buttons tabs */}
            <div className="flex gap-1 bg-[#0a0e17] border border-[#374151] p-0.5 rounded text-[10px] font-mono font-bold mb-3 overflow-x-auto self-start max-w-full">
              <button
                type="button"
                className={`py-1 px-2.5 rounded cursor-pointer uppercase ${
                  currentFilter === 'all' ? "bg-[#111827] text-[#22c55e] border border-[#374151]" : "text-[#9ca3af] hover:text-white"
                }`}
                onClick={() => setCurrentFilter('all')}
              >
                ALL
              </button>
              <button
                type="button"
                className={`py-1 px-2.5 rounded cursor-pointer uppercase ${
                  currentFilter === 'transport' ? "bg-[#111827] text-[#22c55e] border border-[#374151]" : "text-[#9ca3af] hover:text-white"
                }`}
                onClick={() => setCurrentFilter('transport')}
              >
                TRANSPORT
              </button>
              <button
                type="button"
                className={`py-1 px-2.5 rounded cursor-pointer uppercase ${
                  currentFilter === 'food' ? "bg-[#111827] text-[#22c55e] border border-[#374151]" : "text-[#9ca3af] hover:text-white"
                }`}
                onClick={() => setCurrentFilter('food')}
              >
                DIET
              </button>
              <button
                type="button"
                className={`py-1 px-2.5 rounded cursor-pointer uppercase ${
                  currentFilter === 'utilities' ? "bg-[#111827] text-[#22c55e] border border-[#374151]" : "text-[#9ca3af] hover:text-white"
                }`}
                onClick={() => setCurrentFilter('utilities')}
              >
                UTILITIES
              </button>
            </div>

            {/* Logs matching details */}
            <div className="flex-1 overflow-y-auto max-h-[220px] pr-0.5 select-none">
              {filteredActivities.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 text-center text-[#9ca3af]">
                  <span className="text-2xl mb-1.5">🍃</span>
                  <p className="text-xs font-mono font-bold text-[#f9fafb]">NO RECORDED ENTRIES</p>
                  <span className="text-[10px] font-mono text-gray-500 mt-0.5">Logs matching this filter will update on user syncs.</span>
                </div>
              ) : (
                <ul className="space-y-2">
                  {filteredActivities.map((item) => {
                    let icon = '❓';
                    if (item.type.includes('Car')) icon = '🚗';
                    else if (item.type.includes('Metro')) icon = '🚇';
                    else if (item.type.includes('Meat')) icon = '🥩';
                    else if (item.type.includes('Vegetarian')) icon = '🥗';
                    else if (item.type.includes('Electricity')) icon = '⚡';
                    else if (item.type.includes('LPG')) icon = '🔥';

                    const itemDateObj = new Date(item.date);
                    const formattedDate = itemDateObj.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    });

                    return (
                      <li
                        key={item.id}
                        className="bg-[#0a0e17] border border-[#374151] rounded p-2 flex items-center justify-between hover:border-[#22c55e]/30 transition"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded bg-[#111827] text-xs flex items-center justify-center border border-[#374151]">
                            {icon}
                          </div>
                          <div>
                            <h5 className="text-[11px] font-bold font-mono text-white uppercase tracking-wide">{item.type}</h5>
                            <span className="text-[9px] font-mono text-[#9ca3af] mt-0.5 block leading-none">
                              {formattedDate} &bull; {item.amount} {item.unit}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <span className="text-[10px] font-mono font-bold text-rose-400 bg-rose-400/5 border border-rose-400/20 px-1.5 py-0.5 rounded">
                            +{item.co2.toFixed(1)} kg
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteActivityItem(item.id, item.type)}
                            className="text-[#9ca3af] hover:text-rose-400 transition p-1 cursor-pointer"
                            title="Delete entry"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

          </section>

        </div>

      </div>

      {/* AI Insights & Personalized Tips Engine */}
      <section className="bg-[#111827] border border-[#374151] rounded-xl p-5 shadow-md hover:border-[#22c55e]/30 transition duration-200" id="aiInsightsSection">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#374151] pb-4 mb-4">
          <div>
            <h2 className="text-xs font-bold text-white uppercase font-mono tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
              <span>//</span> AI_INSIGHT_INTELLIGENCE
            </h2>
            <p className="text-[10px] text-[#9ca3af] font-mono mt-1">
              Engine calculates carbon hot-spots based on activities logged over the past 7 days.
            </p>
          </div>
          
          <button
            type="button"
            onClick={handleGetPersonalizedTips}
            disabled={isGeneratingTips}
            className="self-start md:self-auto flex items-center gap-2 bg-[#22c55e] hover:bg-[#16a34a] text-[#0a0e17] py-2 px-4 rounded font-mono text-xs font-bold uppercase tracking-wider transition-all duration-300 disabled:opacity-50 shadow-[0_4px_14px_rgba(34,197,94,0.15)] cursor-pointer select-none"
          >
            {isGeneratingTips ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-[#0a0e17] border-t-transparent rounded-full animate-spin"></div>
                Analyzing activities...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                Get personalized tips
              </>
            )}
          </button>
        </div>

        {personalizedTips ? (
          <div className="space-y-4 animate-fade-in">
            {/* Header info showing top category */}
            <div className="bg-[#0a0e17] border border-[#1e2d3e]/60 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <div>
                <span className="text-[8px] font-mono font-bold text-emerald-400 uppercase tracking-widest block mb-0.5">ANALYSIS REPORT</span>
                <p className="text-xs font-mono text-[#f9fafb]">
                  Top Emissions Driver (Past 7 Days): <strong className="text-rose-400 uppercase">{analyzedCategory}</strong>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-[#9ca3af]">Past Week Type Max:</span>
                <span className="text-xs font-mono font-extrabold text-white bg-rose-500/10 border border-rose-500/25 px-2.5 py-0.5 rounded-md">
                  {analyzedPastWeekCO2} kg CO₂
                </span>
              </div>
            </div>

            {/* Grid of Tip Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {personalizedTips.map((tip, idx) => {
                let badgeColor = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
                if (tip.difficulty === "Medium") {
                  badgeColor = "bg-amber-500/10 text-amber-400 border-amber-500/20";
                } else if (tip.difficulty === "Hard") {
                  badgeColor = "bg-rose-500/10 text-rose-400 border-rose-500/20";
                }

                return (
                  <div
                    key={idx}
                    className="bg-[#0a0e17] border border-[#374151] hover:border-[#22c55e]/30 transition-all duration-300 p-4 rounded-xl flex flex-col justify-between gap-3 border-l-4 border-l-emerald-500 group"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-lg group-hover:scale-110 transition-transform duration-200 select-none">
                            {tip.icon}
                          </span>
                          <h4 className="text-[11px] font-extrabold font-mono text-white uppercase tracking-wider">
                            {tip.title}
                          </h4>
                        </div>
                        <span className={`text-[8px] font-mono font-bold uppercase tracking-widest px-1.5 py-0.5 rounded border ${badgeColor}`}>
                          {tip.difficulty}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#9ca3af] leading-normal font-mono">
                        {tip.desc}
                      </p>
                    </div>

                    {/* Savings Badge */}
                    <div className="flex items-center justify-between mt-1 border-t border-[#1e2d3e] pt-2">
                      <span className="text-[9px] font-mono text-gray-500 font-medium">Est. Savings / mo</span>
                      <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                        🍂 {tip.saving} kg CO₂
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-center bg-[#0a0e17] border-dashed border-2 border-[#1e2d3e] rounded-xl">
            <div className="w-10 h-10 rounded-full bg-[#111827] flex items-center justify-center text-[#22c55e] mb-2 border border-[#374151]">
              <Sparkles className="w-4 h-4 animate-bounce" />
            </div>
            <p className="text-xs font-mono font-bold text-white">READY FOR ECO-INSIGHTS</p>
            <p className="text-[10px] font-mono text-[#9ca3af] mt-1 max-w-[320px] leading-normal">
              Click the button above to run our local engine and generate your personalized tips.
            </p>
          </div>
        )}
      </section>

      {/* Sustainable dynamic tips guidelines */}
      <section className="bg-[#111827] border border-[#374151] rounded-xl p-4.5 shadow-md hover:border-[#22c55e]/30 transition duration-200">
        <h2 className="text-xs font-bold text-white uppercase font-mono tracking-wider mb-4 flex items-center gap-2 border-b border-[#374151] pb-2">
          <span>//</span> ECO_EFFICIENCY_METRIC_ADVICE
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {adviceTips.map((tip, i) => (
            <div
              key={i}
              className="bg-[#0a0e17] border border-[#374151] hover:border-[#22c55e]/30 transition p-3 rounded flex flex-col gap-1.5 relative overflow-hidden"
            >
              <div className="flex items-center gap-2 mb-1">
                <div className="w-6 h-6 rounded bg-[#111827] border border-[#374151] text-xs flex items-center justify-center">
                  {tip.icon}
                </div>
                <h4 className="text-[10px] font-bold font-mono text-white uppercase tracking-wider">{tip.title}</h4>
              </div>
              <p className="text-[10px] text-[#9ca3af] leading-normal font-mono">
                {tip.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}
