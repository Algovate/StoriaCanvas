import React, { useState, useEffect } from 'react';
import { saveApiKey, getApiKey, clearApiKey, initSeedream } from '@/services/seedream';
import './ApiSettingsModal.css';

interface ApiSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (apiKey: string) => void;
}

export const ApiSettingsModal: React.FC<ApiSettingsModalProps> = ({
  isOpen,
  onClose,
  onSave,
}) => {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const storedKey = getApiKey();
      if (storedKey) {
        setApiKey(storedKey);
      }
      setError('');
      setSuccess(false);
    }
  }, [isOpen]);

  const handleSave = async () => {
    setError('');
    setSuccess(false);

    if (!apiKey.trim()) {
      setError('请输入 API Key');
      return;
    }

    setIsValidating(true);

    try {
      // 保存 API Key（移除格式限制，接受火山引擎的各种 API Key 格式）
      saveApiKey(apiKey);

      // 初始化服务
      initSeedream({ apiKey, useProxy: true });

      setSuccess(true);
      onSave?.(apiKey);

      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (err) {
      setError('保存失败，请重试');
    } finally {
      setIsValidating(false);
    }
  };

  const handleClear = () => {
    clearApiKey();
    setApiKey('');
    setSuccess(false);
  };

  if (!isOpen) return null;

  return (
    <div className="api-settings-overlay" onClick={onClose}>
      <div className="api-settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="api-settings-header">
          <h2>模型服务认证设置</h2>
          <button className="api-settings-close" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M4 4L16 16M4 16L16 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        <div className="api-settings-body">
          <div className="api-info">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M8 5V8H11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <span>配置认证令牌（Volcengine API Key / Jimeng Session Token）以启用图像与视频生成</span>
          </div>

          <div className="api-form-group">
            <label>API Key</label>
            <div className="api-input-wrapper">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="输入 API Key 或 Session Token"
                className="api-input"
              />
              <button
                className="api-toggle-visibility"
                onClick={() => setShowKey(!showKey)}
                type="button"
              >
                {showKey ? (
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M9 4C5.686 4 3 6.686 3 10C3 13.314 5.686 16 9 16C12.314 16 15 13.314 15 10" stroke="currentColor" strokeWidth="1.5"/>
                    <circle cx="12" cy="7" r="2" fill="currentColor"/>
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M2 9C2 9 5 4 9 4C13 4 16 9 16 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    <circle cx="9" cy="9" r="2" stroke="currentColor" strokeWidth="1.5"/>
                  </svg>
                )}
              </button>
            </div>
            <p className="api-input-hint">
              支持 Volcengine Access Key / API Key 以及 Jimeng session token
            </p>
            <p className="api-input-hint">
              使用 Jimeng 且服务端已配置 token-pool 时，此项可留空
            </p>
          </div>

          {error && (
            <div className="api-error">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <circle cx="8" cy="8" r="6" stroke="#ef4444" strokeWidth="1.5"/>
                <path d="M8 5V9M8 11V11.5" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              {error}
            </div>
          )}

          {success && (
            <div className="api-success">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <circle cx="8" cy="8" r="6" stroke="#22c55e" strokeWidth="1.5"/>
                <path d="M5 8L7 10L11 6" stroke="#22c55e" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              认证信息已保存
            </div>
          )}

          <div className="api-help-section">
            <h4>如何获取认证信息</h4>
            <ol>
              <li>访问 <a href="https://console.volcengine.com/ark" target="_blank" rel="noopener noreferrer">火山引擎控制台</a></li>
              <li>进入「API Key 管理」</li>
              <li>创建或复制现有的 API Key</li>
              <li>确保已开通 Seedream 服务</li>
            </ol>
          </div>
        </div>

        <div className="api-settings-footer">
          <button
            className="api-btn api-btn-secondary"
            onClick={handleClear}
            type="button"
          >
            清除
          </button>
          <button
            className="api-btn api-btn-primary"
            onClick={handleSave}
            disabled={isValidating}
            type="button"
          >
            {isValidating ? '验证中...' : success ? '已保存' : '保存'}
          </button>
        </div>
      </div>
    </div>
  );
};
