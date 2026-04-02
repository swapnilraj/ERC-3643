// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

import "../erc-fix/SSTORE2.sol";

/// @dev Test helper to deploy SSTORE2 blobs from TypeScript tests
contract SSTORE2Helper {
    function write(bytes calldata data) external returns (address pointer) {
        bytes memory m = data;
        return SSTORE2.write(m);
    }
}
