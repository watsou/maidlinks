// Test file to verify profile management functionality
import React from 'react';
import PersonalInfoForm from './components/PersonalInfoForm';
import WorkExperienceForm from './components/WorkExperienceForm';
import ProfileDisplay from './components/ProfileDisplay';
import { HelperProfile } from './types';

// Mock data for testing
const mockProfile: HelperProfile = {
  userId: 'test-user-1',
  personalInfo: {
    name: '陳小美',
    age: 28,
    nationality: 'Philippines',
    languages: ['zh-TW', 'en', 'tl']
  },
  workExperience: {
    yearsOfExperience: 3,
    skills: ['cooking', 'cleaning', 'childcare'],
    previousJobs: [
      {
        id: '1',
        employer: '王先生家',
        position: '家庭傭工',
        duration: '2年',
        responsibilities: ['清潔', '烹飪', '照顧小孩'],
        startDate: new Date('2021-01-01'),
        endDate: new Date('2023-01-01')
      }
    ]
  },
  photos: [
    {
      id: '1',
      url: '/test-photo.jpg',
      filename: 'profile.jpg',
      originalName: 'profile.jpg',
      size: 1024,
      uploadedAt: new Date(),
      isProfilePhoto: true
    }
  ],
  documents: [],
  replyRate: 0.85,
  verificationStatus: {
    identity: true,
    workExperience: true,
    references: false,
    backgroundCheck: false
  }
};

// Test component to verify all components work together
const TestProfileManagement: React.FC = () => {
  const handlePersonalInfoSubmit = async (data: any) => {
    console.log('Personal info submitted:', data);
  };

  const handleWorkExperienceSubmit = async (data: any) => {
    console.log('Work experience submitted:', data);
  };

  return (
    <div className="p-8 space-y-8">
      <h1 className="text-3xl font-bold">Profile Management Test</h1>
      
      <div>
        <h2 className="text-2xl font-semibold mb-4">Personal Info Form</h2>
        <PersonalInfoForm
          initialData={{
            name: mockProfile.personalInfo.name,
            age: mockProfile.personalInfo.age,
            nationality: mockProfile.personalInfo.nationality,
            languages: mockProfile.personalInfo.languages
          }}
          onSubmit={handlePersonalInfoSubmit}
        />
      </div>

      <div>
        <h2 className="text-2xl font-semibold mb-4">Work Experience Form</h2>
        <WorkExperienceForm
          initialData={{
            yearsOfExperience: mockProfile.workExperience.yearsOfExperience,
            skills: mockProfile.workExperience.skills,
            previousJobs: mockProfile.workExperience.previousJobs.map(job => ({
              ...job,
              startDate: job.startDate instanceof Date ? job.startDate.toISOString().split('T')[0] : job.startDate,
              endDate: job.endDate ? (job.endDate instanceof Date ? job.endDate.toISOString().split('T')[0] : job.endDate) : undefined
            }))
          }}
          onSubmit={handleWorkExperienceSubmit}
        />
      </div>

      <div>
        <h2 className="text-2xl font-semibold mb-4">Profile Display</h2>
        <ProfileDisplay
          profile={mockProfile}
          isOwner={true}
          onEdit={() => console.log('Edit clicked')}
        />
      </div>
    </div>
  );
};

export default TestProfileManagement;