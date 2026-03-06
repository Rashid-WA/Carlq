import { supabase } from '../lib/supabase';
import { Assessment, DamageItem, Vehicle } from '../types';
import { Share, Platform, Alert, Clipboard } from 'react-native';

export interface ReportData {
    assessment: Assessment;
    vehicle?: Vehicle;
    damageItems: DamageItem[];
    generatedAt: string;
}

export async function generateReport(assessmentId: string): Promise<ReportData | null> {
    try {
        // Fetch assessment with related data
        const { data: assessment, error } = await supabase
            .from('assessments')
            .select(`
                *,
                damage_items (*),
                vehicles (*)
            `)
            .eq('id', assessmentId)
            .single();

        if (error || !assessment) {
            console.error('Error fetching assessment:', error);
            return null;
        }

        return {
            assessment: assessment,
            vehicle: assessment.vehicles || undefined,
            damageItems: assessment.damage_items || [],
            generatedAt: new Date().toISOString(),
        };
    } catch (error) {
        console.error('Error generating report:', error);
        return null;
    }
}

export function generateReportHTML(data: ReportData): string {
    const { assessment, vehicle, damageItems, generatedAt } = data;

    const vehicleInfo = vehicle
        ? `${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.color ? ` (${vehicle.color})` : ''}`
        : 'Not specified';

    const vinInfo = vehicle?.vin || 'Not provided';
    const plateInfo = vehicle?.license_plate || 'Not provided';

    const damageRows = damageItems.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${formatPartName(item.part_name)}</td>
            <td>${item.damage_type || 'General'}</td>
            <td>${item.severity || 'Moderate'}</td>
            <td>${(item.confidence_score * 100).toFixed(0)}%</td>
            <td>₹${item.estimated_cost.toFixed(2)}</td>
        </tr>
    `).join('');

    const laborCost = assessment.labor_cost || Math.round(assessment.total_estimated_cost * 0.4);
    const partsCost = assessment.parts_cost || Math.round(assessment.total_estimated_cost * 0.6);

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>CarIQ Damage Assessment Report</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            line-height: 1.6;
            color: #1f2937;
            background: #f9fafb;
            padding: 20px;
        }
        .container {
            max-width: 800px;
            margin: 0 auto;
            background: white;
            border-radius: 12px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }
        .header {
            background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }
        .logo {
            font-size: 32px;
            font-weight: bold;
            margin-bottom: 8px;
        }
        .report-title {
            font-size: 18px;
            opacity: 0.9;
        }
        .report-id {
            font-size: 12px;
            opacity: 0.7;
            margin-top: 8px;
        }
        .content {
            padding: 30px;
        }
        .section {
            margin-bottom: 30px;
        }
        .section-title {
            font-size: 18px;
            font-weight: 600;
            color: #4F46E5;
            margin-bottom: 16px;
            padding-bottom: 8px;
            border-bottom: 2px solid #E5E7EB;
        }
        .info-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 16px;
        }
        .info-item {
            background: #F9FAFB;
            padding: 12px 16px;
            border-radius: 8px;
        }
        .info-label {
            font-size: 12px;
            color: #6B7280;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .info-value {
            font-size: 16px;
            font-weight: 500;
            margin-top: 4px;
        }
        .damage-image {
            width: 100%;
            max-height: 300px;
            object-fit: cover;
            border-radius: 8px;
            margin-bottom: 20px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 16px;
        }
        th, td {
            padding: 12px;
            text-align: left;
            border-bottom: 1px solid #E5E7EB;
        }
        th {
            background: #F3F4F6;
            font-weight: 600;
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #6B7280;
        }
        td {
            font-size: 14px;
        }
        .cost-summary {
            background: linear-gradient(135deg, #10B981 0%, #059669 100%);
            color: white;
            padding: 24px;
            border-radius: 12px;
            margin-top: 20px;
        }
        .cost-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 8px;
        }
        .cost-row.total {
            border-top: 1px solid rgba(255,255,255,0.3);
            padding-top: 12px;
            margin-top: 12px;
            font-size: 20px;
            font-weight: bold;
        }
        .disclaimer {
            font-size: 12px;
            color: #9CA3AF;
            text-align: center;
            padding: 20px;
            background: #F9FAFB;
        }
        .footer {
            text-align: center;
            padding: 20px;
            font-size: 12px;
            color: #6B7280;
        }
        @media print {
            body {
                background: white;
                padding: 0;
            }
            .container {
                box-shadow: none;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">🚗 CarIQ</div>
            <div class="report-title">Vehicle Damage Assessment Report</div>
            <div class="report-id">Report ID: ${assessment.id}</div>
        </div>

        <div class="content">
            <div class="section">
                <h2 class="section-title">📋 Assessment Details</h2>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">Assessment Date</div>
                        <div class="info-value">${new Date(assessment.created_at).toLocaleDateString()}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">Status</div>
                        <div class="info-value">${assessment.status.toUpperCase()}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">Report Generated</div>
                        <div class="info-value">${new Date(generatedAt).toLocaleString()}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">Damages Detected</div>
                        <div class="info-value">${damageItems.length} item(s)</div>
                    </div>
                </div>
            </div>

            <div class="section">
                <h2 class="section-title">🚙 Vehicle Information</h2>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">Vehicle</div>
                        <div class="info-value">${vehicleInfo}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">VIN</div>
                        <div class="info-value">${vinInfo}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">License Plate</div>
                        <div class="info-value">${plateInfo}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">Mileage</div>
                        <div class="info-value">${vehicle?.mileage ? vehicle.mileage.toLocaleString() + ' km' : 'Not provided'}</div>
                    </div>
                </div>
            </div>

            <div class="section">
                <h2 class="section-title">📸 Damage Image</h2>
                <img src="${assessment.image_url}" alt="Vehicle Damage" class="damage-image" />
            </div>

            <div class="section">
                <h2 class="section-title">🔍 Damage Analysis</h2>
                ${damageItems.length > 0 ? `
                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Part</th>
                            <th>Damage Type</th>
                            <th>Severity</th>
                            <th>Confidence</th>
                            <th>Est. Cost</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${damageRows}
                    </tbody>
                </table>
                ` : '<p>No specific damage items detected.</p>'}

                <div class="cost-summary">
                    <div class="cost-row">
                        <span>Parts</span>
                        <span>₹${partsCost.toFixed(2)}</span>
                    </div>
                    <div class="cost-row">
                        <span>Labor</span>
                        <span>₹${laborCost.toFixed(2)}</span>
                    </div>
                    <div class="cost-row total-row">
                        <span>Total Estimate</span>
                        <span>₹${assessment.total_estimated_cost.toFixed(2)}</span>
                    </div>
                </div>
            </div>
        </div>

        <div class="disclaimer">
            <p><strong>Disclaimer:</strong> This is an AI-generated estimate based on image analysis. 
            Actual repair costs may vary depending on location, labor rates, parts availability, and 
            hidden damage discovered during repair. This report is for informational purposes only 
            and should not be considered a binding quote.</p>
        </div>

        <div class="footer">
            <p>Generated by CarIQ - AI-Powered Vehicle Damage Estimation</p>
            <p>© ${new Date().getFullYear()} CarIQ. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
}

export async function saveAndShareReport(assessmentId: string): Promise<{ success: boolean; error?: string }> {
    try {
        const reportData = await generateReport(assessmentId);
        if (!reportData) {
            return { success: false, error: 'Failed to generate report data' };
        }

        const { assessment, damageItems, vehicle } = reportData;

        // Generate a text summary for sharing
        const vehicleInfo = vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model}` : 'Vehicle not specified';
        const damageList = damageItems.map((d, i) =>
            `${i + 1}. ${d.damage_type} (${d.severity || 'N/A'}) - ₹${d.estimated_cost?.toFixed(2) || '0.00'}`
        ).join('\n');

        const shareText = `🚗 CarIQ Damage Assessment Report

📋 Assessment ID: ${assessmentId.slice(0, 8)}
📅 Date: ${new Date(assessment.created_at).toLocaleDateString()}
🚙 Vehicle: ${vehicleInfo}

🔍 Damages Detected: ${damageItems.length}
${damageList || 'No specific damages listed'}

💰 Total Estimate: ₹${assessment.total_estimated_cost?.toFixed(2) || '0.00'}

⚠️ This is an AI-generated estimate. Actual costs may vary.

Generated by CarIQ - AI-Powered Vehicle Damage Estimation`;

        await Share.share({
            message: shareText,
            title: 'CarIQ Damage Report',
        });

        return { success: true };
    } catch (error: any) {
        console.error('Error saving/sharing report:', error);
        return { success: false, error: error.message };
    }
}

export async function generateInsuranceReport(assessmentId: string): Promise<string> {
    const reportData = await generateReport(assessmentId);
    if (!reportData) {
        throw new Error('Failed to generate report data');
    }

    const { assessment, vehicle, damageItems } = reportData;

    // Generate insurance-specific text report
    let report = `
================================================================================
                    VEHICLE DAMAGE ASSESSMENT REPORT
                         For Insurance Purposes
================================================================================

REPORT INFORMATION
------------------
Report ID: ${assessment.id}
Generated: ${new Date().toISOString()}
Assessment Date: ${assessment.created_at}
Status: ${assessment.status.toUpperCase()}

VEHICLE INFORMATION
-------------------
${vehicle ? `
Make: ${vehicle.make}
Model: ${vehicle.model}
Year: ${vehicle.year}
VIN: ${vehicle.vin || 'Not Provided'}
License Plate: ${vehicle.license_plate || 'Not Provided'}
Color: ${vehicle.color || 'Not Specified'}
Mileage: ${vehicle.mileage ? vehicle.mileage.toLocaleString() + ' km' : 'Not Provided'}
` : 'No vehicle information available.'}

DAMAGE ASSESSMENT
-----------------
Number of Damages Detected: ${damageItems.length}

Itemized Damage List:
${damageItems.map((item, i) => `
  ${i + 1}. ${formatPartName(item.part_name)}
     - Damage Type: ${item.damage_type || 'General Damage'}
     - Severity: ${item.severity || 'Moderate'}
     - AI Confidence: ${(item.confidence_score * 100).toFixed(1)}%
     - Estimated Repair Cost: ₹${item.estimated_cost?.toFixed(2) || '0.00'}`
    ).join('\n')}

COST SUMMARY
------------
=== ESTIMATED COSTS ===
Parts Cost: ₹${(assessment.parts_cost || assessment.total_estimated_cost * 0.6).toFixed(2)}
Labor Cost: ₹${(assessment.labor_cost || assessment.total_estimated_cost * 0.4).toFixed(2)}
------------------------
TOTAL ESTIMATED COST: ₹${assessment.total_estimated_cost?.toFixed(2) || '0.00'}

IMAGE REFERENCE
---------------
Damage Photo URL: ${assessment.image_url}

DISCLAIMER
----------
This assessment was generated using AI-powered image analysis technology.
The estimates provided are based on typical repair costs and may vary based on:
- Geographic location and local labor rates
- Parts availability and pricing fluctuations
- Additional hidden damage discovered during repair
- Choice of OEM vs. aftermarket parts
- Insurance policy coverage and deductibles

This report is intended for informational purposes and does not constitute
a formal repair estimate or insurance claim authorization.

================================================================================
                    Generated by CarIQ - AI Damage Estimation
                           www.cariq.app
================================================================================
`;

    return report;
}

function formatPartName(partName: string): string {
    return partName
        .replace(/_/g, ' ')
        .replace(/\b\w/g, l => l.toUpperCase());
}

export async function emailReport(
    assessmentId: string,
    recipientEmail: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const reportData = await generateReport(assessmentId);
        if (!reportData) {
            return { success: false, error: 'Failed to generate report' };
        }

        // In production, this would call an email service API
        // For now, we'll save to Supabase for a backend to process
        const { error } = await supabase
            .from('report_emails')
            .insert({
                assessment_id: assessmentId,
                recipient_email: recipientEmail,
                status: 'pending',
                report_html: generateReportHTML(reportData),
            });

        if (error) throw error;

        return { success: true };
    } catch (error: any) {
        console.error('Error emailing report:', error);
        return { success: false, error: error.message };
    }
}
