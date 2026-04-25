import OpenAI from 'openai';

// Direct SambaNova Cloud Client (preferred for speed)
const directClient = new OpenAI({
  apiKey: import.meta.env.VITE_SAMBANOVA_API_KEY || localStorage.getItem('SAMBANOVA_API_KEY') || 'dummy_key',
  baseURL: "https://api.sambanova.ai/v1",
  dangerouslyAllowBrowser: true
});

// Existing AIMLAPI Aggregator (fallback)
const aggregatorClient = new OpenAI({
  apiKey: import.meta.env.VITE_AIMLAPI_KEY || 'dummy_key',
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
    if (headerLower.includes('name') || headerLower.includes('student') || headerLower === 'full name') {
      classification.studentName = header;
      return;
    }
    if (headerLower.includes('roll') || headerLower.includes('registration') || headerLower.includes('reg') || headerLower.includes('id')) {
      classification.rollNumber = header;
      return;
    }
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
    const client = (import.meta.env.VITE_SAMBANOVA_API_KEY || localStorage.getItem('SAMBANOVA_API_KEY')) ? directClient : aggregatorClient;
    const model = (client === directClient) ? "Llama-4-Maverick-17B-128E-Instruct" : "meta-llama/Llama-4-Maverick-17B-128E-Instruct";

    const response = await client.chat.completions.create({
      model: model,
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
      response_format: { type: "json_object" }
    });

    let result;
    try {
      result = JSON.parse(response.choices[0].message.content || "{}");
    } catch (e) {
      return inferColumnType(headers, data);
    }

    const classification = {
      ...result,
      message: 'Successfully classified columns using SambaNova Llama'
    } as ColumnClassification;

    // Strict filter
    if (classification.subjectColumns) {
      classification.subjectColumns = classification.subjectColumns.filter(sub => {
        const lower = sub.toLowerCase().replace(/[^a-z0-9]/g, '');
        const isUtility = ['sno', 'slno', 'serialno', 'serialnumber', 'id', 'srno', 'no'].includes(lower);
        if (isUtility) {
          classification.otherColumns = classification.otherColumns || [];
          if (!classification.otherColumns.includes(sub)) classification.otherColumns.push(sub);
          return false;
        }
        return true;
      });
    }

    return classification;
  } catch (error) {
    return inferColumnType(headers, data);
  }
}