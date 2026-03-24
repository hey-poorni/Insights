import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: import.meta.env.VITE_AIMLAPI_KEY || 'dummy_key_to_prevent_crash',
  baseURL: "https://api.aimlapi.com/v1",
  dangerouslyAllowBrowser: true
});

export interface ColumnClassification {
  studentName?: string;
  rollNumber?: string;
  subjectColumns: string[];
  otherColumns: string[];
  message: string;
}

function inferColumnType(headers: string[], data: any[]): ColumnClassification {
  const classification: ColumnClassification = {
    subjectColumns: [],
    otherColumns: [],
    message: 'Using automatic classification'
  };

  headers.forEach(header => {
    const headerLower = header.toLowerCase();
    
    // Check for student name column
    if (
      headerLower.includes('name') || 
      headerLower.includes('student') ||
      headerLower === 'full name'
    ) {
      classification.studentName = header;
      return;
    }

    // Check for roll number column
    if (
      headerLower.includes('roll') ||
      headerLower.includes('registration') ||
      headerLower.includes('reg') ||
      headerLower.includes('id')
    ) {
      classification.rollNumber = header;
      return;
    }

    // Check for subject columns (typically have numeric values)
    const isNumeric = data.every(row => {
      const value = row[header];
      return value === null || value === '' || !isNaN(value);
    });

    if (isNumeric && !headerLower.includes('roll') && !headerLower.includes('id')) {
      classification.subjectColumns.push(header);
    } else {
      classification.otherColumns.push(header);
    }
  });

  return classification;
}

export async function classifyColumns(headers: string[], data: any[] = []): Promise<ColumnClassification> {
  try {
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an expert at analyzing academic data structures. Your task is to identify which columns represent student information and subject marks. Respond in JSON format with studentName (column name for student's name), rollNumber (column name for roll/registration number), subjectColumns (array of column names that represent subject marks), and otherColumns (array of remaining columns)."
        },
        {
          role: "user",
          content: `Analyze these column headers and classify them: ${JSON.stringify(headers)}`
        }
      ],
      temperature: 0.1,
      top_p: 0.1
    });

    let result;
    try {
      result = JSON.parse(response.choices[0].message.content || "{}");
    } catch (e) {
      return inferColumnType(headers, data);
    }

    const classification = {
      ...result,
      message: 'Successfully classified columns using AI'
    } as ColumnClassification;

    // Strict filter: Force generic serial columns into 'otherColumns' instead of 'subjectColumns'
    if (classification.subjectColumns) {
      classification.subjectColumns = classification.subjectColumns.filter(sub => {
        const lower = sub.toLowerCase().replace(/[^a-z0-9]/g, '');
        const isUtility = ['sno', 'slno', 'serialno', 'serialnumber', 'id', 'srno', 'no'].includes(lower);
        if (isUtility) {
          classification.otherColumns = classification.otherColumns || [];
          if (!classification.otherColumns.includes(sub)) {
            classification.otherColumns.push(sub);
          }
          return false;
        }
        return true;
      });
    }

    return classification;
  } catch (error) {
    console.warn('Error classifying columns with AI, falling back to automatic classification:', error);
    const classification = inferColumnType(headers, data);
    
    // Strict filter for the fallback too
    if (classification.subjectColumns) {
      classification.subjectColumns = classification.subjectColumns.filter(sub => {
        const lower = sub.toLowerCase().replace(/[^a-z0-9]/g, '');
        const isUtility = ['sno', 'slno', 'serialno', 'serialnumber', 'id', 'srno', 'no'].includes(lower);
        if (isUtility) {
          classification.otherColumns = classification.otherColumns || [];
          if (!classification.otherColumns.includes(sub)) {
            classification.otherColumns.push(sub);
          }
          return false;
        }
        return true;
      });
    }
    return classification;
  }
}