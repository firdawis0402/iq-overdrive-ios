import Foundation
import Security

final class CocoService {
    private let keyService = Bundle.main.bundleIdentifier ?? "com.firdawis0402.iqoverdrive"
    private let keyAccount = "coco-api-key"
    private let session: URLSession

    init() {
        let configuration = URLSessionConfiguration.ephemeral
        configuration.timeoutIntervalForRequest = 70
        configuration.timeoutIntervalForResource = 95
        configuration.requestCachePolicy = .reloadIgnoringLocalCacheData
        configuration.httpCookieStorage = nil
        configuration.urlCache = nil
        self.session = URLSession(configuration: configuration)
    }

    func handle(action: String, payload: [String: Any]) async -> [String: Any] {
        switch action {
        case "hasKey":
            return success(["hasKey": readKey() != nil])
        case "saveKey":
            guard let key = (payload["apiKey"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines),
                  !key.isEmpty else {
                return failure("API Key 不能为空")
            }
            guard key.count <= 4096 else { return failure("API Key 长度异常") }
            return saveKey(key) ? success(["hasKey": true]) : failure("无法将 API Key 保存到 Keychain")
        case "clearKey":
            deleteKey()
            return success(["hasKey": false])
        case "chat":
            return await chat(payload: payload)
        default:
            return failure("不支持的 Coco 操作")
        }
    }

    private func chat(payload: [String: Any]) async -> [String: Any] {
        guard let apiKey = readKey(), !apiKey.isEmpty else {
            return failure("尚未在 iPhone Keychain 中保存 API Key")
        }
        guard let rawBase = payload["baseUrl"] as? String else { return failure("缺少 API Base URL") }
        guard let model = (payload["model"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines), !model.isEmpty else {
            return failure("缺少模型名称")
        }
        let trimmedBase = rawBase.trimmingCharacters(in: .whitespacesAndNewlines)
            .trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        let endpointString = trimmedBase.lowercased().hasSuffix("/chat/completions")
            ? trimmedBase : trimmedBase + "/chat/completions"
        guard let endpoint = URL(string: endpointString),
              endpoint.scheme?.lowercased() == "https",
              let host = endpoint.host, !host.isEmpty else {
            return failure("API Base URL 必须是有效的 HTTPS 地址")
        }
        guard let rawMessages = payload["messages"] as? [[String: Any]], !rawMessages.isEmpty, rawMessages.count <= 30 else {
            return failure("对话消息格式无效")
        }
        var messages: [[String: String]] = []
        for item in rawMessages {
            guard let role = item["role"] as? String, ["system", "user", "assistant"].contains(role),
                  let content = item["content"] as? String, !content.isEmpty else {
                return failure("对话消息格式无效")
            }
            messages.append(["role": role, "content": String(content.prefix(12000))])
        }
        let requestBody: [String: Any] = [
            "model": model,
            "messages": messages,
            "temperature": 0.7,
            "stream": false
        ]
        guard JSONSerialization.isValidJSONObject(requestBody),
              let body = try? JSONSerialization.data(withJSONObject: requestBody) else {
            return failure("无法创建 API 请求")
        }
        var request = URLRequest(url: endpoint)
        request.httpMethod = "POST"
        request.httpBody = body
        request.cachePolicy = .reloadIgnoringLocalCacheData
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.setValue("Bearer " + apiKey, forHTTPHeaderField: "Authorization")
        request.setValue("IQOverdrive-Coco/1.0 (iOS)", forHTTPHeaderField: "User-Agent")

        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await session.data(for: request)
        } catch let error as URLError {
            if error.code == .timedOut {
                return failure("请求超时，请检查网络或更换 API 地址后重试")
            }
            return failure("无法连接 API。请检查网络、Base URL 和服务状态")
        } catch {
            return failure("网络请求失败：\(error.localizedDescription)")
        }
        guard let http = response as? HTTPURLResponse else { return failure("API 返回了无效响应") }
        let json = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
        guard (200...299).contains(http.statusCode) else {
            let serverMessage = ((json?["error"] as? [String: Any])?["message"] as? String)
                ?? (json?["message"] as? String) ?? ""
            return failure(httpMessage(status: http.statusCode, server: serverMessage))
        }
        guard let root = json else { return failure("API 返回的内容不是有效 JSON") }
        let content = extractContent(from: root)
        guard !content.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
            return failure("API 返回成功，但没有可显示的回复内容")
        }
        var result: [String: Any] = ["content": content]
        if let usage = root["usage"] as? [String: Any] {
            var safeUsage: [String: Any] = [:]
            for key in ["prompt_tokens", "completion_tokens", "total_tokens"] {
                if let value = usage[key] as? Int { safeUsage[key] = value }
                else if let number = usage[key] as? NSNumber { safeUsage[key] = number.intValue }
            }
            if !safeUsage.isEmpty { result["usage"] = safeUsage }
        }
        return success(result)
    }

    private func extractContent(from root: [String: Any]) -> String {
        guard let choices = root["choices"] as? [[String: Any]],
              let first = choices.first,
              let message = first["message"] as? [String: Any] else {
            return ""
        }
        if let text = message["content"] as? String {
            return text
        }
        if let parts = message["content"] as? [[String: Any]] {
            return parts.compactMap { part in
                if let text = part["text"] as? String { return text }
                if let text = part["content"] as? String { return text }
                return nil
            }.joined()
        }
        return ""
    }

    private func httpMessage(status: Int, server: String) -> String {
        let suffix = server.isEmpty ? "" : "：" + String(server.prefix(220))
        switch status {
        case 400:
            return "请求参数不被 API 接受，请检查模型名称和 Base URL" + suffix
        case 401, 403:
            return "API Key 无效、已过期或没有访问该模型的权限"
        case 404:
            return "API 地址或模型不存在，请检查 Base URL 与模型名称" + suffix
        case 429:
            return "API 请求过于频繁或额度不足，请稍后重试并检查账户余额"
        case 500...599:
            return "AI 服务暂时不可用（HTTP \(status)），请稍后重试"
        default:
            return "API 请求失败（HTTP \(status)）" + suffix
        }
    }

    private func success(_ data: [String: Any]) -> [String: Any] {
        ["ok": true, "data": data]
    }

    private func failure(_ message: String) -> [String: Any] {
        ["ok": false, "error": message]
    }

    // MARK: - Keychain

    private func baseQuery() -> [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keyService,
            kSecAttrAccount as String: keyAccount
        ]
    }

    @discardableResult
    private func saveKey(_ value: String) -> Bool {
        guard let data = value.data(using: .utf8) else { return false }
        SecItemDelete(baseQuery() as CFDictionary)
        var item = baseQuery()
        item[kSecValueData as String] = data
        item[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        return SecItemAdd(item as CFDictionary, nil) == errSecSuccess
    }

    private func readKey() -> String? {
        var query = baseQuery()
        query[kSecReturnData as String] = true
        query[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data else {
            return nil
        }
        return String(data: data, encoding: .utf8)
    }

    private func deleteKey() {
        SecItemDelete(baseQuery() as CFDictionary)
    }
}
