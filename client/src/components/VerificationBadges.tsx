import React from 'react';
import { VerificationStatus } from '../types';

interface VerificationBadgesProps {
  verificationStatus: VerificationStatus;
  size?: 'sm' | 'md' | 'lg';
  showLabels?: boolean;
}

const VerificationBadges: React.FC<VerificationBadgesProps> = ({
  verificationStatus,
  size = 'md',
  showLabels = true
}) => {
  const badges = [
    {
      key: 'identity',
      label: '身份認證',
      icon: (
        <svg className="w-full h-full" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
        </svg>
      ),
      verified: verificationStatus.identity
    },
    {
      key: 'workExperience',
      label: '工作經驗',
      icon: (
        <svg className="w-full h-full" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M6 6V5a3 3 0 013-3h2a3 3 0 013 3v1h2a2 2 0 012 2v3.57A22.952 22.952 0 0110 13a22.95 22.95 0 01-8-1.43V8a2 2 0 012-2h2zm2-1a1 1 0 011-1h2a1 1 0 011 1v1H8V5zm1 5a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd" />
          <path d="M2 13.692V16a2 2 0 002 2h12a2 2 0 002-2v-2.308A24.974 24.974 0 0110 15c-2.796 0-5.487-.46-8-1.308z" />
        </svg>
      ),
      verified: verificationStatus.workExperience
    },
    {
      key: 'references',
      label: '推薦信',
      icon: (
        <svg className="w-full h-full" fill="currentColor" viewBox="0 0 20 20">
          <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
          <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
        </svg>
      ),
      verified: verificationStatus.references
    },
    {
      key: 'backgroundCheck',
      label: '背景調查',
      icon: (
        <svg className="w-full h-full" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
      ),
      verified: verificationStatus.backgroundCheck
    }
  ];

  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  const containerClasses = {
    sm: 'space-x-1',
    md: 'space-x-2',
    lg: 'space-x-3'
  };

  const verifiedCount = badges.filter(badge => badge.verified).length;

  if (verifiedCount === 0) {
    return (
      <div className="flex items-center space-x-1">
        <span className="text-xs text-gray-500">未認證</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center ${containerClasses[size]}`}>
      {badges.map((badge) => (
        <div
          key={badge.key}
          className="group relative"
          title={showLabels ? badge.label : undefined}
        >
          <div
            className={`${sizeClasses[size]} ${
              badge.verified
                ? 'text-green-600'
                : 'text-gray-300'
            } transition-colors`}
          >
            {badge.icon}
          </div>
          
          {showLabels && (
            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
              {badge.label}
              {badge.verified && (
                <span className="ml-1 text-green-400">✓</span>
              )}
            </div>
          )}
        </div>
      ))}
      
      {verifiedCount > 0 && (
        <span className="text-xs text-gray-600 ml-2">
          {verifiedCount}/4 已認證
        </span>
      )}
    </div>
  );
};

export default VerificationBadges;