import Dependency from '../models/Dependency.js';
import Service from '../models/Service.js';
import Simulation from '../models/Simulation.js';

export async function getDashboard(_req, res) {
  const [
    totalServices,
    totalDependencies,
    criticalServices,
    totalSimulations,
    serviceDistributionRaw,
    criticalityDistributionRaw,
    recentSimulations,
  ] = await Promise.all([
    Service.countDocuments(),
    Dependency.countDocuments(),
    Service.countDocuments({ criticality: 'Critical' }),
    Simulation.countDocuments(),
    Service.aggregate([
      { $group: { _id: '$type', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
    ]),
    Service.aggregate([
      { $group: { _id: '$criticality', count: { $sum: 1 } } },
    ]),
    Simulation.find()
      .select(
        'failedServiceName failedServiceType failedServiceCriticality affectedCount totalServices impactPercentage criticalServicesAffected createdAt'
      )
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  const serviceDistribution = serviceDistributionRaw.map((entry) => ({
    type: entry._id,
    count: entry.count,
  }));

  const criticalityDistribution = criticalityDistributionRaw.map((entry) => ({
    criticality: entry._id,
    count: entry.count,
  }));

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalServices,
        totalDependencies,
        criticalServices,
        totalSimulations,
      },
      serviceDistribution,
      criticalityDistribution,
      recentSimulations,
      latestSimulation: recentSimulations[0] || null,
    },
  });
}
